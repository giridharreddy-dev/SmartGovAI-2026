"""Shared HTTP response envelopes, request parsing, and runtime lookup helpers."""

import os
import sys
from typing import Any

from flask import current_app, jsonify, request

API_NAME = "SmartGovAI"
API_VERSION = "1.0.0"
API_DESCRIPTION = "SmartGovAI public API for scheme lookup and simplification."


def api_response(data: dict[str, Any], status_code: int = 200) -> Any:
    """Wrap response data in the standard JSON envelope used by the API."""
    response = {
        "api_name": API_NAME,
        "api_version": API_VERSION,
        "api_description": API_DESCRIPTION,
        **data,
    }
    if "status" not in response:
        response["status"] = "success"
    return jsonify(response), status_code


def api_error(
    message: str,
    status_code: int = 400,
    error_code: str | None = None,
    details: Any = None,
) -> Any:
    """Build a consistent JSON error response for API failures."""
    payload: dict[str, Any] = {
        "status": "error",
        "error": message,
    }
    if error_code:
        payload["error_code"] = error_code
    if details is not None:
        payload["details"] = details
    return jsonify(payload), status_code


def get_json_object() -> tuple[dict[str, Any], None] | tuple[None, Any]:
    """Parse the request JSON body as a dictionary, rejecting non-object payloads."""
    data = request.get_json(silent=True)
    if data is None:
        return {}, None
    if not isinstance(data, dict):
        return None, api_error(
            "Request body must be a JSON object.",
            400,
            error_code="INVALID_JSON_PAYLOAD",
        )
    return data, None


def parse_positive_int(value: Any) -> int | None:
    """Parse a positive integer while rejecting booleans and non-numeric values."""
    if isinstance(value, bool):
        return None
    try:
        parsed = int(value)
    except (TypeError, ValueError):
        return None
    return parsed if parsed > 0 else None


def get_trusted_proxy_count() -> int:
    """Return configured trusted reverse-proxy hop count, defaulting to 0."""
    raw = os.environ.get("TRUSTED_PROXIES", "0").strip()
    try:
        count = int(raw)
    except ValueError:
        return 0
    return max(0, count)


def get_client_ip() -> str:
    """Return client IP safely without trusting spoofable headers when unproxied."""
    if get_trusted_proxy_count() > 0:
        forwarded = request.headers.get("X-Forwarded-For", "").split(",")[0].strip()
        return forwarded or (request.remote_addr or "")
    return request.remote_addr or ""


def get_smartgov_state() -> dict[str, Any]:
    """Return the shared SmartGov runtime state attached to the active Flask app."""
    return current_app.extensions["smartgov"]


def resolve_app_attr(name: str, default: Any) -> Any:
    """Resolve an attribute via the imported `app` module when available.

    Preserves compatibility with unit tests that patch symbols on `app.<symbol>`.
    """
    app_module = sys.modules.get("app")
    if app_module is not None and hasattr(app_module, name):
        return getattr(app_module, name)
    runtime_module = current_app.extensions.get("runtime_module")
    if runtime_module is not None and hasattr(runtime_module, name):
        return getattr(runtime_module, name)
    return default
