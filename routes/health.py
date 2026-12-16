"""Health, readiness, and version endpoints."""

import os
import sqlite3
from datetime import UTC, datetime
from typing import Any

from flask import Blueprint

import database
from api_helpers import (
    API_DESCRIPTION,
    API_NAME,
    API_VERSION,
    api_response,
    get_smartgov_state,
    resolve_app_attr,
)
from config import AUDIO_DIR, UPLOAD_DIR
from extensions import limiter
from logger_config import logger
from services.gemini_service import is_gemini_available

health_bp = Blueprint("health", __name__)


def build_health_status() -> dict[str, Any]:
    """Collect health and availability details for monitoring endpoints."""
    state = get_smartgov_state()
    schemes = state["schemes"]
    startup_time = state["startup_time"]
    gemini_check = resolve_app_attr("is_gemini_available", is_gemini_available)
    db_module = resolve_app_attr("database", database)

    upload_ok = os.path.exists(UPLOAD_DIR) and os.access(UPLOAD_DIR, os.W_OK)
    audio_ok = os.path.exists(AUDIO_DIR) and os.access(AUDIO_DIR, os.W_OK)

    db_ok = True
    try:
        with db_module.get_connection() as conn:
            conn.execute("SELECT 1")
    except sqlite3.Error:
        db_ok = False

    checks = {
        "upload_dir": "ok" if upload_ok else "failed",
        "audio_dir": "ok" if audio_ok else "failed",
        "database": "ok" if db_ok else "failed",
    }
    status = "ok" if upload_ok and audio_ok and db_ok else "degraded"
    if status != "ok":
        logger.warning("Health check degraded: checks=%s", checks)

    now = datetime.now(UTC)
    return {
        "service": API_NAME,
        "status": status,
        "schemes": len(schemes),
        "gemini_pdf_support": gemini_check(),
        "checks": checks,
        "startup_time": startup_time.isoformat(),
        "current_time": now.isoformat(),
        "uptime_seconds": int((now - startup_time).total_seconds()),
    }


@health_bp.route("/healthz")
@limiter.exempt
def healthz() -> Any:
    """Return a lightweight JSON liveness status for the service."""
    startup_time = get_smartgov_state()["startup_time"]
    now = datetime.now(UTC)
    return api_response(
        {
            "service": API_NAME,
            "status": "ok",
            "current_time": now.isoformat(),
            "uptime_seconds": int((now - startup_time).total_seconds()),
        }
    )


@health_bp.route("/health")
@limiter.exempt
def health() -> Any:
    """Alias for the health endpoint."""
    return healthz()


@health_bp.route("/readyz")
@limiter.exempt
def readyz() -> Any:
    """Return a JSON readiness status for the service, checking dependencies."""
    status_data = build_health_status()
    status_code = 200 if status_data["status"] == "ok" else 503
    return api_response(status_data, status_code)


@health_bp.route("/version")
def version() -> Any:
    """Return API version and metadata."""
    startup_time = get_smartgov_state()["startup_time"]
    return api_response(
        {
            "version": API_VERSION,
            "name": API_NAME,
            "description": API_DESCRIPTION,
            "startup_time": startup_time.isoformat(),
        }
    )
