"""Admin login, logout, and analytics dashboard routes."""

import os
import secrets
import sqlite3
from typing import Any

from flask import Blueprint, flash, g, redirect, render_template, request, session, url_for

import database
from api_helpers import api_error, api_response, get_smartgov_state, resolve_app_attr
from auth import require_admin_token
from extensions import ADMIN_LOGIN_LIMIT, limiter
from logger_config import logger

admin_bp = Blueprint("admin", __name__)


def _safe_next_url(raw_next: str | None) -> str:
    """Validate post-login redirect targets to allow local paths only."""
    if not raw_next:
        return url_for("analytics")
    if not raw_next.startswith("/") or raw_next.startswith("//") or "\\" in raw_next:
        return url_for("analytics")
    return raw_next


@admin_bp.route("/admin")
@admin_bp.route("/admin/dashboard")
@require_admin_token
def admin_dashboard() -> Any:
    """Alias for the Admin Analytics & SQLite Dashboard."""
    return redirect(url_for("analytics"))


@admin_bp.route("/admin/login", methods=["GET", "POST"])
@limiter.limit(ADMIN_LOGIN_LIMIT, methods=["POST"])
def admin_login() -> Any:
    """Browser-based login for the Impact Dashboard."""
    admin_token = os.environ.get("ADMIN_TOKEN", "").strip()
    if not admin_token:
        flash("Admin access is not configured on this server.", "error")
        return render_template("admin_login.html", csp_nonce=g.csp_nonce)

    if request.method == "POST":
        token = request.form.get("token", "").strip()
        if token and secrets.compare_digest(token, admin_token):
            session.clear()
            session["admin_authenticated"] = True
            return redirect(_safe_next_url(request.args.get("next")))
        flash("Invalid authentication token.", "error")

    return render_template("admin_login.html", csp_nonce=g.csp_nonce)


@admin_bp.route("/admin/logout")
def admin_logout() -> Any:
    """Clear admin session."""
    session.pop("admin_authenticated", None)
    return redirect(url_for("admin_login"))


@admin_bp.route("/analytics")
@require_admin_token
def analytics() -> Any:
    """Return analytics rendered from SQLite feedback stats and scheme catalog."""
    db_module = resolve_app_attr("database", database)
    try:
        with db_module.get_connection() as conn:
            cur = conn.cursor()
            cur.execute(
                """
                SELECT r.scheme_name,
                       COUNT(f.id) AS feedback_count,
                       ROUND(AVG(f.rating), 2) AS avg_rating
                FROM requests r
                LEFT JOIN feedback f ON r.id = f.request_id
                GROUP BY r.scheme_name
                ORDER BY feedback_count DESC, avg_rating DESC
                """
            )
            stats = cur.fetchall()
            summary = (
                db_module.get_analytics_summary()
                if hasattr(db_module, "get_analytics_summary")
                else {"metrics": db_module.get_dashboard_metrics(), "counts": {}, "recent_feedback": [], "recent_staff_reports": []}
            )
            metrics = summary["metrics"]
    except sqlite3.Error:
        logger.exception("Failed to load analytics dashboard data.")
        return api_error(
            "Analytics data is temporarily unavailable.",
            503,
            error_code="ANALYTICS_UNAVAILABLE",
        )

    state = get_smartgov_state()
    return render_template(
        "analytics.html",
        stats=stats,
        metrics=metrics,
        summary=summary,
        schemes=state["schemes"],
        csp_nonce=g.csp_nonce,
    )


@admin_bp.route("/api/admin/sqlite/summary", methods=["GET"])
@require_admin_token
def api_admin_sqlite_summary() -> Any:
    """Return live SQLite row counts and recent feedback/grievance entries."""
    db_module = resolve_app_attr("database", database)
    return api_response(db_module.get_analytics_summary())


@admin_bp.route("/api/admin/sqlite/table/<table_name>", methods=["GET"])
@require_admin_token
def api_admin_sqlite_table(table_name: str) -> Any:
    """List rows from an allowlisted SQLite table."""
    db_module = resolve_app_attr("database", database)
    limit = request.args.get("limit", default=100, type=int)
    rows = db_module.list_table_rows(table_name, limit=limit)
    if rows is None:
        return api_error("Unknown SQLite table requested.", 404, error_code="INVALID_TABLE")
    return api_response({"table": table_name, "count": len(rows), "rows": rows})


@admin_bp.route("/api/admin/sqlite/table/<table_name>/<int:row_id>", methods=["DELETE"])
@require_admin_token
def api_admin_sqlite_delete(table_name: str, row_id: int) -> Any:
    """Delete a moderation record from an allowlisted SQLite feedback table."""
    db_module = resolve_app_attr("database", database)
    deleted = db_module.delete_table_row(table_name, row_id)
    if not deleted:
        return api_error("Record not found or table cannot be modified.", 404, error_code="NOT_FOUND")
    return api_response({"deleted": True, "table": table_name, "id": row_id})


@admin_bp.route("/api/admin/sqlite/schemes", methods=["GET"])
@require_admin_token
def api_admin_sqlite_schemes() -> Any:
    """Return searchable scheme catalog summary rows for the Admin Explorer."""
    schemes = get_smartgov_state()["schemes"]
    q = (request.args.get("q") or "").strip().lower()
    items = []
    for name, data in schemes.items():
        te_name = str(data.get("telugu_name") or "")
        cat = str(data.get("category") or "")
        level = str(data.get("level") or "")
        kw_blob = " ".join(str(k) for k in (data.get("keywords") or []))
        if (
            q
            and q not in name.lower()
            and q not in te_name.lower()
            and q not in cat.lower()
            and q not in kw_blob.lower()
        ):
            continue
        items.append(
            {
                "scheme_name": name,
                "telugu_name": te_name,
                "level": level,
                "category": cat,
                "benefit_amount": data.get("benefit_amount", ""),
                "helpline_numbers": data.get("helpline_numbers", []),
                "last_updated": data.get("last_updated", ""),
            }
        )
    return api_response({"count": len(items), "schemes": items})
