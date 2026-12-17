"""Public web views, facility locator, offline cache, and QR endpoints."""

import math
import os
from datetime import UTC, datetime
from typing import Any

from flask import (
    Blueprint,
    Response,
    current_app,
    g,
    jsonify,
    redirect,
    render_template,
    request,
    url_for,
)

from api_helpers import api_error, api_response, get_smartgov_state
from extensions import limiter
from services.catalog_service import load_schemes
from services.portal_proxy_service import fetch_portal_with_ssrf_guard
from services.qr_service import generate_qr_image
from services.scheme_pdf_export import find_scheme_for_download, render_printable_scheme_html
from utils import calculate_distance, generate_slug

public_bp = Blueprint("public", __name__)


def _serialize_scheme_entry(name: str, data: dict[str, Any]) -> dict[str, Any]:
    """Serialize a scheme catalog record for API batch/offline responses."""
    voice_rel = (
        data["audio_file"].removeprefix("static/")
        if data.get("audio_file")
        and os.path.exists(os.path.join(current_app.root_path, data["audio_file"]))
        else None
    )
    voice_url = url_for("static", filename=voice_rel) if voice_rel else None
    entry = dict(data)
    entry["scheme_name"] = name
    entry["voice_url"] = voice_url
    return entry


@public_bp.route("/")
def index() -> Any:
    """Render the homepage with available schemes."""
    state = get_smartgov_state()
    return render_template(
        "index.html",
        schemes=state["schemes"],
        scheme_names=state["scheme_names"],
        csp_nonce=g.csp_nonce,
    )


@public_bp.route("/offline.html")
def offline() -> Any:
    """Render an offline fallback page."""
    return render_template("offline.html")


@public_bp.route("/scheme/<slug>")
def scheme_by_slug(slug: str) -> Any:
    """Public route to view a specific scheme by slug."""
    state = get_smartgov_state()
    scheme_name = state["slug_to_scheme"].get(slug)
    if not scheme_name:
        return redirect(url_for("index"))
    return render_template(
        "index.html",
        schemes=state["schemes"],
        scheme_names=state["scheme_names"],
        csp_nonce=g.csp_nonce,
        auto_open_scheme=scheme_name,
    )


@public_bp.route("/qr/<slug>.png")
@limiter.limit("30 per minute")
def qr_code(slug: str) -> Any:
    """Generate a QR code PNG for a specific scheme."""
    state = get_smartgov_state()
    if slug not in state["slug_to_scheme"]:
        return "Not found", 404

    scheme_url = url_for("scheme_by_slug", slug=slug, _external=True)
    qr_bytes = generate_qr_image(scheme_url)
    if not qr_bytes:
        return "QR service unavailable", 503

    return Response(qr_bytes, mimetype="image/png")


@public_bp.route("/local-locations", methods=["GET"])
def local_locations() -> Any:
    """Return local help locations for a scheme and village."""
    schemes = get_smartgov_state()["schemes"]
    scheme_name = request.args.get("scheme_name")
    village = request.args.get("village", "")
    if not scheme_name or scheme_name not in schemes:
        return api_error("Scheme not found", 404, error_code="SCHEME_NOT_FOUND")
    scheme = schemes[scheme_name]
    locations = scheme.get("local_help_locations", {})
    return api_response(
        {
            "scheme_name": scheme_name,
            "village": village,
            "locations": locations,
            "note_te": "కృపయా భూ-తొందరకు సమీపకు ఆసుపత్రిని సందర్శించండి.",
            "note_en": "Please visit nearby hospital / health centre.",
            "emergency": "108" if "ambulance" in scheme.get("category", "").lower() else "",
        }
    )


@public_bp.route("/api/facilities", methods=["GET"])
def api_facilities() -> Any:
    """Return all facilities or nearest facilities if lat/lng are provided."""
    facilities_data = get_smartgov_state()["facilities_data"]
    lat_str = request.args.get("lat")
    lng_str = request.args.get("lng")
    radius_str = request.args.get("radius")

    if not lat_str or not lng_str:
        type_filter = (request.args.get("type") or "").strip().upper()
        dist_filter = (request.args.get("district") or "").strip().lower()
        filtered = facilities_data
        if type_filter and type_filter not in {"ALL", "NONE"}:
            filtered = [
                f
                for f in filtered
                if type_filter in str(f.get("type") or f.get("facility_type") or "").upper()
            ]
        if dist_filter:
            filtered = [
                f
                for f in filtered
                if dist_filter in str(f.get("district") or "").lower()
            ]
        return api_response({"data": filtered, "count": len(filtered)})

    try:
        user_lat = float(lat_str)
        user_lng = float(lng_str)
        if (
            not math.isfinite(user_lat)
            or not math.isfinite(user_lng)
            or not (-90 <= user_lat <= 90)
            or not (-180 <= user_lng <= 180)
        ):
            return api_error(
                "Invalid latitude or longitude range.",
                400,
                "INVALID_COORDINATES",
            )
        radius = float(radius_str) if radius_str else None
        if radius is not None and (not math.isfinite(radius) or radius < 0):
            return api_error(
                "Radius must be zero or greater.",
                400,
                "INVALID_RADIUS",
            )
    except ValueError:
        return api_error(
            "Invalid latitude, longitude, or radius parameters.",
            400,
            "INVALID_PARAMS",
        )

    nearby_facilities = []
    for facility in facilities_data:
        fac_lat = facility.get("lat")
        fac_lng = facility.get("lng")
        if fac_lat is None or fac_lng is None:
            continue

        distance = calculate_distance(user_lat, user_lng, fac_lat, fac_lng)
        if radius is not None and distance > radius:
            continue

        fac_copy = facility.copy()
        fac_copy["distance_km"] = round(distance, 2)
        nearby_facilities.append(fac_copy)

    nearby_facilities.sort(key=lambda item: item["distance_km"])

    return api_response({"data": nearby_facilities, "count": len(nearby_facilities)})


@public_bp.route("/api/facilities/nearby", methods=["GET"])
def api_facilities_nearby() -> Any:
    """Return healthcare facilities within radius_km of given coordinates."""
    facilities_data = get_smartgov_state()["facilities_data"]
    lat_str = request.args.get("lat")
    lng_str = request.args.get("lng")
    radius_str = request.args.get("radius", "15")
    fac_type = (request.args.get("type") or "all").strip()[:60]

    try:
        user_lat = float(lat_str or "")
        user_lng = float(lng_str or "")
        radius = float(radius_str)
    except ValueError:
        return api_error("Valid lat and lng coordinates required.", 400, "INVALID_COORDINATES")

    if (
        not math.isfinite(user_lat)
        or not math.isfinite(user_lng)
        or not (-90 <= user_lat <= 90)
        or not (-180 <= user_lng <= 180)
    ):
        return api_error("Valid lat and lng coordinates required.", 400, "INVALID_COORDINATES")

    if not math.isfinite(radius) or radius < 0:
        return api_error("Radius must be zero or greater.", 400, "INVALID_RADIUS")
    radius = min(max(radius, 1.0), 500.0)

    matches: list[dict[str, Any]] = []
    upper_type = fac_type.upper()
    for facility in facilities_data:
        fac_lat = facility.get("lat", facility.get("latitude"))
        fac_lng = facility.get("lng", facility.get("longitude"))
        if fac_lat is None or fac_lng is None:
            continue
        if upper_type not in {"", "ALL"}:
            ftype = str(facility.get("type") or facility.get("facility_type") or "").upper()
            if upper_type not in ftype:
                continue
        dist = calculate_distance(user_lat, user_lng, float(fac_lat), float(fac_lng))
        if dist <= radius:
            item = dict(facility)
            item["distance_km"] = round(dist, 2)
            matches.append(item)

    matches.sort(key=lambda item: item["distance_km"])
    return jsonify(
        {
            "success": True,
            "user_location": {"lat": user_lat, "lng": user_lng},
            "radius_km": radius,
            "type_filter": fac_type,
            "count": len(matches),
            "facilities": matches,
        }
    )


@public_bp.route("/api/schemes/summary", methods=["GET"])
def api_schemes_summary() -> Any:
    """Return high-level counts and category breakdown for dashboard hydration."""
    schemes = get_smartgov_state()["schemes"]
    categories: dict[str, int] = {}
    ap_count = 0
    national_count = 0

    for data in schemes.values():
        if data.get("level") == "Andhra Pradesh":
            ap_count += 1
        elif data.get("level") == "National":
            national_count += 1
        cat = str(data.get("category") or "Other")
        categories[cat] = categories.get(cat, 0) + 1

    return jsonify(
        {
            "success": True,
            "totalSchemes": len(schemes),
            "apCount": ap_count,
            "nationalCount": national_count,
            "categoriesCount": len(categories),
            "categories": categories,
        }
    )


@public_bp.route("/api/schemes/batch", methods=["GET"])
def api_schemes_batch() -> Any:
    """Return a paginated, optionally filtered slice of the scheme catalog."""
    schemes = get_smartgov_state()["schemes"]
    limit = min(max(request.args.get("limit", default=25, type=int), 1), 100)
    page = max(request.args.get("page", default=1, type=int), 1)
    offset_arg = request.args.get("offset", type=int)
    offset = max(offset_arg, 0) if offset_arg is not None else (page - 1) * limit
    category = (request.args.get("category") or "").strip().lower()
    level = (request.args.get("level") or "").strip()
    search = (request.args.get("search") or request.args.get("q") or "").strip().lower()

    entries: list[tuple[str, dict[str, Any]]] = []
    for name, data in schemes.items():
        if level and level.lower() != "all":
            if level.lower() == "ap" and data.get("level") != "Andhra Pradesh":
                continue
            if level.lower() != "ap" and data.get("level") != level:
                continue
        if category and category not in str(data.get("category") or "").lower():
            continue
        if search:
            haystack = " ".join(
                [
                    name,
                    str(data.get("telugu_name") or ""),
                    str(data.get("hindi_name") or ""),
                    str(data.get("category") or ""),
                    str(data.get("english_description") or ""),
                    str(data.get("telugu_description") or ""),
                    str(data.get("hindi_description") or ""),
                ]
            ).lower()
            if search not in haystack:
                continue
        entries.append((name, data))

    total = len(entries)
    total_pages = max(1, math.ceil(total / limit))
    slice_entries = entries[offset : offset + limit]

    batch_schemes: dict[str, Any] = {}
    batch_list: list[dict[str, Any]] = []
    for name, data in slice_entries:
        serialized = _serialize_scheme_entry(name, data)
        batch_schemes[name] = serialized
        batch_list.append(serialized)

    return jsonify(
        {
            "success": True,
            "page": page,
            "limit": limit,
            "offset": offset,
            "total": total,
            "totalPages": total_pages,
            "nextOffset": offset + limit if offset + limit < total else None,
            "nextPage": page + 1 if offset + limit < total else None,
            "count": len(slice_entries),
            "schemes": batch_schemes,
            "schemesList": batch_list,
        }
    )


@public_bp.route("/api/schemes", methods=["GET"])
def api_schemes() -> Any:
    """Return full schemes dictionary or paginated batch when limit/page is set."""
    if request.args.get("page") or request.args.get("limit"):
        return api_schemes_batch()
    schemes = get_smartgov_state()["schemes"]
    return jsonify({name: _serialize_scheme_entry(name, data) for name, data in schemes.items()})


@public_bp.route("/api/schemes/refresh", methods=["POST"])
def api_schemes_refresh() -> Any:
    """Reload catalog JSON from disk into runtime state."""
    load_schemes.cache_clear()
    fresh = load_schemes()
    state = get_smartgov_state()
    state["schemes"] = fresh
    state["scheme_names"] = list(fresh.keys())
    state["slug_to_scheme"] = {
        data.get("slug") or generate_slug(name): name for name, data in fresh.items()
    }
    return jsonify({"success": True, "schemes_count": len(fresh)})


@public_bp.route("/api/proxy-portal", methods=["GET"])
@limiter.limit("30 per minute")
def api_proxy_portal() -> Any:
    """SSRF-hardened iframe proxy for viewing official government scheme portals."""
    target_url = request.args.get("url", "")
    lang = request.args.get("lang", "en")
    status_code, body, headers = fetch_portal_with_ssrf_guard(
        target_url,
        lang=lang,
        csp_nonce=getattr(g, "csp_nonce", ""),
    )
    return Response(body, status=status_code, headers=headers)


@public_bp.route("/api/download-scheme-pdf", methods=["GET"])
@public_bp.route("/download-scheme-pdf", methods=["GET"])
def download_scheme_pdf() -> Any:
    """Render an A4 printable official scheme summary & checklist."""
    schemes = get_smartgov_state()["schemes"]
    raw_name = request.args.get("scheme_name") or request.args.get("name") or ""
    lang = request.args.get("lang", "en")
    resolved = find_scheme_for_download(raw_name, schemes)
    if not resolved:
        return api_error("Scheme not found.", 404, error_code="SCHEME_NOT_FOUND")
    scheme_name, scheme_data = resolved
    html_doc = render_printable_scheme_html(
        scheme_name,
        scheme_data,
        lang=lang,
        csp_nonce=getattr(g, "csp_nonce", ""),
    )
    return Response(html_doc, status=200, mimetype="text/html; charset=utf-8")


@public_bp.route("/offline-cache", methods=["GET"])
def offline_cache() -> Any:
    """Return cached scheme metadata for offline clients."""
    schemes = get_smartgov_state()["schemes"]
    return api_response(
        {
            "schemes": len(schemes),
            "schemes_list": {
                name: {
                    "telugu_name": data.get("telugu_name"),
                    "hindi_name": data.get("hindi_name"),
                    "category": data.get("category"),
                    "level": data.get("level"),
                    "icon": data.get("icon"),
                    "english_description": data.get("english_description"),
                    "telugu_description": data.get("telugu_description"),
                    "hindi_description": data.get("hindi_description"),
                    "benefit_amount": data.get("benefit_amount"),
                    "benefit_amount_te": data.get("benefit_amount_te"),
                    "benefit_amount_hi": data.get("benefit_amount_hi"),
                    "helpline_numbers": data.get("helpline_numbers"),
                    "contact_office_te": data.get("contact_office_te"),
                    "eligibility_confirmation_te": data.get("eligibility_confirmation_te"),
                    "eligibility_confirmation_hi": data.get("eligibility_confirmation_hi"),
                    "simplified": data.get("simplified"),
                    "telugu": data.get("telugu"),
                    "hindi": data.get("hindi"),
                    "last_updated": data.get("last_updated"),
                    # Scheme data stores audio files as "static/audio/...", while
                    # url_for("static") expects a path relative to static/.
                    "voice_url": (
                        url_for("static", filename=data["audio_file"].removeprefix("static/"))
                        if data.get("audio_file")
                        and os.path.exists(os.path.join(current_app.root_path, data["audio_file"]))
                        else None
                    ),
                }
                for name, data in schemes.items()
            },
            "emergency_numbers": {
                "ambulance": "108",
                "health_advice": "104",
                "phc_help": "Check your village",
            },
            "timestamp": datetime.now(UTC).isoformat(),
        }
    )
