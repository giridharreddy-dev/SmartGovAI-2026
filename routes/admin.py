"""Admin login, logout, and analytics dashboard routes."""

import os
import secrets
import sqlite3
from typing import Any

from flask import Blueprint, flash, redirect, render_template, request, session, url_for

import database
from api_helpers import api_error, resolve_app_attr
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


@admin_bp.route("/admin/login", methods=["GET", "POST"])
@limiter.limit(ADMIN_LOGIN_LIMIT, methods=["POST"])
def admin_login() -> Any:
    """Browser-based login for the Impact Dashboard."""
    admin_token = os.environ.get("ADMIN_TOKEN", "").strip()
    if not admin_token:
        flash("Admin access is not configured on this server.", "error")
        return render_template("admin_login.html")

    if request.method == "POST":
        token = request.form.get("token", "").strip()
        if token and secrets.compare_digest(token, admin_token):
            session.clear()
            session["admin_authenticated"] = True
            return redirect(_safe_next_url(request.args.get("next")))
        flash("Invalid authentication token.", "error")

    return render_template("admin_login.html")


@admin_bp.route("/admin/logout")
def admin_logout() -> Any:
    """Clear admin session."""
    session.pop("admin_authenticated", None)
    return redirect(url_for("admin_login"))


@admin_bp.route("/analytics")
@require_admin_token
def analytics() -> Any:
    """Return analytics rendered from feedback stats."""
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
            metrics = db_module.get_dashboard_metrics()
    except sqlite3.Error:
        logger.exception("Failed to load analytics dashboard data.")
        return api_error(
            "Analytics data is temporarily unavailable.",
            503,
            error_code="ANALYTICS_UNAVAILABLE",
        )

    return render_template("analytics.html", stats=stats, metrics=metrics)
