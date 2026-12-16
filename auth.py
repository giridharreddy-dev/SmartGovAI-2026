"""Authentication helpers for admin-protected endpoints."""

import os
import secrets
from functools import wraps
from typing import Any

from flask import jsonify, redirect, request, session, url_for

from logger_config import logger


def require_admin_token(func):
    """Gate an endpoint behind a valid admin session or Bearer token."""

    @wraps(func)
    def decorated(*args: Any, **kwargs: Any) -> Any:
        admin_token = os.environ.get("ADMIN_TOKEN", "").strip()
        if not admin_token:
            logger.warning(
                "Admin endpoint '%s' accessed but ADMIN_TOKEN is not configured.",
                request.path,
            )
            return (
                jsonify(
                    {
                        "status": "error",
                        "error": "Admin access is not configured on this server.",
                        "error_code": "ADMIN_NOT_CONFIGURED",
                    }
                ),
                401,
            )

        if session.get("admin_authenticated"):
            return func(*args, **kwargs)

        auth_header = request.headers.get("Authorization", "")
        if auth_header.startswith("Bearer "):
            token = auth_header[len("Bearer ") :]
            if secrets.compare_digest(token, admin_token):
                return func(*args, **kwargs)
            logger.warning(
                "Unauthorized access attempt on '%s' — invalid token.",
                request.path,
            )
            return (
                jsonify(
                    {
                        "status": "error",
                        "error": "Invalid authentication token.",
                        "error_code": "INVALID_TOKEN",
                    }
                ),
                401,
            )

        logger.warning(
            "Unauthorized access attempt on '%s' — missing session or Authorization header.",
            request.path,
        )

        if request.accept_mimetypes.best_match(["text/html", "application/json"]) == "text/html":
            return redirect(url_for("admin_login", next=request.path))

        return (
            jsonify(
                {
                    "status": "error",
                    "error": "Authentication required.",
                    "error_code": "AUTH_REQUIRED",
                }
            ),
            401,
        )

    return decorated
