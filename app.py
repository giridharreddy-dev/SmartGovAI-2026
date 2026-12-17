"""Flask application factory and backward-compatible WSGI entrypoint for SmartGovAI."""

import os
import secrets
import sqlite3
import sys
import threading
import time
from datetime import UTC, datetime
from typing import Any

from flask import Flask, current_app, g, render_template, request
from werkzeug.exceptions import HTTPException
from werkzeug.middleware.proxy_fix import ProxyFix

import database
from api_helpers import (
    API_DESCRIPTION,
    API_NAME,
    API_VERSION,
    api_error,
    api_response,
    get_client_ip,
    get_trusted_proxy_count,
)
from config import (
    AUDIO_DIR,
    DEBUG_MODE,
    MAX_STREAM_UPLOAD_SIZE,
    SERVER_HOST,
    SERVER_PORT,
    UPLOAD_DIR,
)
from extensions import csrf, get_rate_limit_settings, limiter
from logger_config import logger
from routes import register_blueprints
from services.audio_service import generate_telugu_audio, generate_text_audio
from services.catalog_service import load_facilities, load_schemes, validate_scheme
from services.chat_service import (
    catalog_chat_fallback,
    generate_chat_response,
    retrieve_relevant_schemes,
)
from services.gemini_service import is_gemini_available, simplify_document
from services.pdf_service import extract_text_with_ocr_fallback, is_ocr_available
from services.semantic_search import index_schemes
from services.semantic_search import semantic_search as perform_semantic_search
from utils import validate_pdf_content

_API_JSON_PREFIXES = (
    "/simplify",
    "/chat",
    "/feedback",
    "/enhanced-feedback",
    "/staff-report",
    "/whatsapp-share",
    "/api",
    "/healthz",
    "/readyz",
    "/eligibility-check",
    "/document-checklist",
)


def handle_unexpected_exception(error: Exception) -> Any:
    """Report unexpected errors without changing Flask HTTP error responses."""
    if isinstance(error, HTTPException):
        prefers_json = (
            request.accept_mimetypes.accept_json and not request.accept_mimetypes.accept_html
        )
        if prefers_json or request.path.startswith(_API_JSON_PREFIXES):
            error_code = "RATE_LIMITED" if error.code == 429 else f"HTTP_{error.code}"
            return api_error(str(error.description), error.code or 500, error_code=error_code)
        return error

    logger.exception("Unhandled exception: %s", error)
    return api_error("An unexpected error occurred.", 500, error_code="UNHANDLED_EXCEPTION")


def _register_request_hooks(flask_app: Flask) -> None:
    """Attach per-request logging, rate-limit sync, and security headers."""

    @flask_app.before_request
    def before_request_setup() -> None:
        # Sync Flask-Limiter state dynamically so tests toggling app.config take effect.
        limiter.enabled = bool(current_app.config.get("RATELIMIT_ENABLED", True))
        g.start_time = time.perf_counter()
        g.csp_nonce = secrets.token_urlsafe(16)
        client_ip = get_client_ip()
        logger.info(
            "Request received: method='%s' endpoint='%s' client_ip='%s'",
            request.method,
            request.endpoint or request.path,
            client_ip,
        )

    @flask_app.after_request
    def log_request_end(response: Any) -> Any:
        duration = time.perf_counter() - getattr(g, "start_time", time.perf_counter())
        client_ip = get_client_ip()
        logger.info(
            "Request completed: method='%s' endpoint='%s' status=%s "
            "client_ip='%s' duration=%.3f sec",
            request.method,
            request.endpoint or request.path,
            response.status_code,
            client_ip,
            duration,
        )

        response.headers.setdefault("X-Content-Type-Options", "nosniff")
        response.headers.setdefault("X-Frame-Options", "SAMEORIGIN")
        response.headers.setdefault("X-XSS-Protection", "1; mode=block")
        response.headers.setdefault("Referrer-Policy", "strict-origin-when-cross-origin")
        response.headers.setdefault(
            "Permissions-Policy",
            "geolocation=(self), microphone=(self)",
        )

        nonce = getattr(g, "csp_nonce", "")
        csp_policy = (
            "default-src 'self'; "
            f"script-src 'self' 'nonce-{nonce}'; "
            "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; "
            "font-src 'self' https://fonts.gstatic.com; "
            "connect-src 'self'; "
            "media-src 'self'; "
            "frame-src 'self'; "
            "img-src 'self' data: blob: https://*.tile.openstreetmap.org;"
        )
        response.headers.setdefault("Content-Security-Policy", csp_policy)
        return response


def _register_error_handlers(flask_app: Flask) -> None:
    """Register structured HTTP and fallback error handlers."""

    @flask_app.errorhandler(413)
    def too_large(_error: Any) -> Any:
        size_mb = MAX_STREAM_UPLOAD_SIZE // (1024 * 1024)
        return api_error(
            f"File too large. Please upload a document below {size_mb} MB.",
            413,
            error_code="PAYLOAD_TOO_LARGE",
        )

    @flask_app.errorhandler(404)
    def not_found(_error: Any) -> Any:
        if request.accept_mimetypes.accept_json and not request.accept_mimetypes.accept_html:
            return api_error("Resource not found.", 404, error_code="NOT_FOUND")
        return render_template("offline.html"), 404

    @flask_app.errorhandler(500)
    def internal_error(error: Any) -> Any:
        logger.exception("Unhandled server error: %s", error)
        return api_error(
            "An unexpected server error occurred.",
            500,
            error_code="INTERNAL_SERVER_ERROR",
        )

    flask_app.register_error_handler(Exception, handle_unexpected_exception)


def create_app(test_config: dict[str, Any] | None = None) -> Flask:
    """Create and configure the SmartGovAI Flask application."""
    flask_app = Flask(__name__)
    rate_settings = get_rate_limit_settings()

    flask_app.config.update(
        MAX_CONTENT_LENGTH=MAX_STREAM_UPLOAD_SIZE,
        SESSION_COOKIE_HTTPONLY=True,
        SESSION_COOKIE_SAMESITE="Lax",
        SESSION_COOKIE_SECURE=os.environ.get("SESSION_COOKIE_SECURE", "0").lower()
        in {"1", "true", "yes"},
        RATELIMIT_STORAGE_URI=rate_settings["storage_uri"],
        RATELIMIT_STRATEGY="fixed-window",
        RATELIMIT_DEFAULT=rate_settings["default"],
    )

    if test_config:
        flask_app.config.update(test_config)

    is_testing = bool(flask_app.config.get("TESTING") or os.environ.get("TESTING") == "true")
    flask_app.config["TESTING"] = is_testing
    flask_app.config["TEMPLATES_AUTO_RELOAD"] = bool(DEBUG_MODE or is_testing)

    if is_testing:
        flask_app.config.setdefault("WTF_CSRF_ENABLED", False)
        flask_app.config.setdefault("RATELIMIT_ENABLED", False)

    secret_key = str(
        flask_app.config.get("SECRET_KEY") or os.environ.get("SECRET_KEY", "")
    ).strip()
    if not secret_key:
        if is_testing:
            secret_key = "testing-secret-key"
        else:
            raise RuntimeError("SECRET_KEY is not set. Please add it to your .env file.")
    flask_app.secret_key = secret_key

    logger.info("Startup: Gemini AI %s", "enabled" if is_gemini_available() else "disabled")
    logger.info("Startup: OCR support %s", "available" if is_ocr_available() else "not installed")
    if flask_app.config["RATELIMIT_STORAGE_URI"] == "memory://":
        logger.warning(
            "Startup: Rate limiting uses in-memory storage (not shared across workers). "
            "Set REDIS_URL for production."
        )

    try:
        database.init_db()
    except sqlite3.Error:
        logger.warning(
            "Database initialization failed (disk may be read-only). "
            "Running in read-only mode — feedback and analytics will be unavailable."
        )

    os.makedirs(AUDIO_DIR, exist_ok=True)
    os.makedirs(UPLOAD_DIR, exist_ok=True)

    try:
        loaded_schemes = load_schemes()
        loaded_names = list(loaded_schemes.keys())
        loaded_slugs = {data["slug"]: name for name, data in loaded_schemes.items()}
        logger.info("Startup: loaded %d valid schemes.", len(loaded_schemes))
    except Exception:
        logger.exception("Failed to load schemes database.")
        raise

    loaded_facilities = load_facilities()
    logger.info("Startup: loaded %d facilities.", len(loaded_facilities))

    flask_app.extensions["smartgov"] = {
        "schemes": loaded_schemes,
        "scheme_names": loaded_names,
        "slug_to_scheme": loaded_slugs,
        "facilities_data": loaded_facilities,
        "startup_time": datetime.now(UTC),
    }
    flask_app.extensions["runtime_module"] = sys.modules.get(__name__)

    trusted_proxies = get_trusted_proxy_count()
    if trusted_proxies > 0:
        flask_app.wsgi_app = ProxyFix(  # type: ignore[method-assign]
            flask_app.wsgi_app,
            x_for=trusted_proxies,
            x_proto=trusted_proxies,
            x_host=trusted_proxies,
            x_prefix=trusted_proxies,
        )

    _register_request_hooks(flask_app)
    csrf.init_app(flask_app)

    # Always initialize Flask-Limiter hooks/storage so toggling RATELIMIT_ENABLED in tests works.
    desired_ratelimit_enabled = bool(flask_app.config.get("RATELIMIT_ENABLED", True))
    flask_app.config["RATELIMIT_ENABLED"] = True
    limiter.enabled = True
    limiter.init_app(flask_app)
    flask_app.config["RATELIMIT_ENABLED"] = desired_ratelimit_enabled
    limiter.enabled = desired_ratelimit_enabled

    _register_error_handlers(flask_app)
    register_blueprints(flask_app)

    return flask_app


app = create_app()
_runtime_state = app.extensions["smartgov"]
schemes = _runtime_state["schemes"]
scheme_names = _runtime_state["scheme_names"]
slug_to_scheme = _runtime_state["slug_to_scheme"]
facilities_data = _runtime_state["facilities_data"]
STARTUP_TIME = _runtime_state["startup_time"]

__all__ = [
    "API_DESCRIPTION",
    "API_NAME",
    "API_VERSION",
    "STARTUP_TIME",
    "api_error",
    "api_response",
    "app",
    "catalog_chat_fallback",
    "create_app",
    "database",
    "extract_text_with_ocr_fallback",
    "facilities_data",
    "generate_chat_response",
    "generate_telugu_audio",
    "generate_text_audio",
    "handle_unexpected_exception",
    "is_gemini_available",
    "is_ocr_available",
    "load_facilities",
    "load_schemes",
    "perform_semantic_search",
    "retrieve_relevant_schemes",
    "scheme_names",
    "schemes",
    "simplify_document",
    "slug_to_scheme",
    "validate_pdf_content",
    "validate_scheme",
]


if __name__ == "__main__":
    logger.info("Starting SmartGovAI server...")
    threading.Thread(target=index_schemes, daemon=True).start()
    app.run(debug=DEBUG_MODE, host=SERVER_HOST, port=SERVER_PORT)
