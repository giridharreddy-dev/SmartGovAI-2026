"""Flask Blueprint registration and backward-compatible endpoint aliasing."""

from flask import Flask, url_for
from werkzeug.routing import BuildError

from routes.admin import admin_bp
from routes.ai import ai_bp
from routes.feedback import feedback_bp
from routes.health import health_bp
from routes.public import public_bp

LEGACY_ENDPOINT_ALIASES = {
    "index": "public.index",
    "offline": "public.offline",
    "scheme_by_slug": "public.scheme_by_slug",
    "qr_code": "public.qr_code",
    "local_locations": "public.local_locations",
    "api_facilities": "public.api_facilities",
    "offline_cache": "public.offline_cache",
    "healthz": "health.healthz",
    "health": "health.health",
    "readyz": "health.readyz",
    "version": "health.version",
    "chat": "ai.chat",
    "simplify": "ai.simplify",
    "api_semantic_search": "ai.api_semantic_search",
    "api_tts": "ai.api_tts",
    "feedback": "feedback.feedback",
    "eligibility_check": "feedback.eligibility_check",
    "document_checklist": "feedback.document_checklist",
    "whatsapp_share": "feedback.whatsapp_share",
    "enhanced_feedback": "feedback.enhanced_feedback",
    "staff_report": "feedback.staff_report",
    "admin_login": "admin.admin_login",
    "admin_logout": "admin.admin_logout",
    "admin_dashboard": "admin.admin_dashboard",
    "analytics": "admin.analytics",
    "api_schemes": "public.api_schemes",
    "api_schemes_summary": "public.api_schemes_summary",
    "api_schemes_batch": "public.api_schemes_batch",
    "api_facilities_nearby": "public.api_facilities_nearby",
    "api_proxy_portal": "public.api_proxy_portal",
    "download_scheme_pdf": "public.download_scheme_pdf",
    "api_chat": "ai.api_chat",
    "simplify_stream": "ai.simplify_stream",
}


def _legacy_url_build_error_handler(error: BuildError, endpoint: str, values: dict) -> str:
    """Resolve unprefixed legacy endpoint names (e.g. `url_for('simplify')`)."""
    mapped_endpoint = LEGACY_ENDPOINT_ALIASES.get(endpoint)
    if mapped_endpoint:
        return url_for(mapped_endpoint, **values)
    raise error


def register_blueprints(app: Flask) -> None:
    """Register all application Blueprints and legacy endpoint aliases."""
    app.register_blueprint(public_bp)
    app.register_blueprint(health_bp)
    app.register_blueprint(ai_bp)
    app.register_blueprint(feedback_bp)
    app.register_blueprint(admin_bp)
    app.url_build_error_handlers.append(_legacy_url_build_error_handler)
