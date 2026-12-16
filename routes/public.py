"""Public web views, facility locator, offline cache, and QR endpoints."""

import math
import os
from datetime import UTC, datetime
from typing import Any

from flask import Blueprint, Response, current_app, g, redirect, render_template, request, url_for

from api_helpers import api_error, api_response, get_smartgov_state
from extensions import limiter
from services.qr_service import generate_qr_image
from utils import calculate_distance

public_bp = Blueprint("public", __name__)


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
        return api_response({"data": facilities_data, "count": len(facilities_data)})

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
                    "category": data.get("category"),
                    "simplified": data.get("simplified"),
                    "telugu": data.get("telugu"),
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
