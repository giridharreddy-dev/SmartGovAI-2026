"""Shared Flask extensions and rate-limit settings for SmartGovAI."""

import os

from flask_limiter import Limiter
from flask_limiter.util import get_remote_address
from flask_wtf.csrf import CSRFProtect


def get_rate_limit_settings() -> dict[str, str]:
    """Read rate-limit settings from environment variables with safe defaults."""
    return {
        "storage_uri": os.environ.get("REDIS_URL", "").strip() or "memory://",
        "default": os.environ.get("RATELIMIT_DEFAULT", "200 per day; 50 per hour"),
        "simplify": os.environ.get("RATELIMIT_SIMPLIFY", "200 per minute; 1000 per hour"),
        "feedback": os.environ.get("RATELIMIT_FEEDBACK", "200 per minute"),
        "report": os.environ.get("RATELIMIT_REPORT", "200 per minute"),
        "chat": os.environ.get("RATELIMIT_CHAT", "15 per minute; 100 per hour"),
        "tts": os.environ.get("RATELIMIT_TTS", "30 per minute"),
        "admin_login": os.environ.get("RATELIMIT_ADMIN_LOGIN", "10 per minute"),
    }


_RATE_LIMITS = get_rate_limit_settings()

DEFAULT_LIMIT = _RATE_LIMITS["default"]
SIMPLIFY_LIMIT = _RATE_LIMITS["simplify"]
FEEDBACK_LIMIT = _RATE_LIMITS["feedback"]
REPORT_LIMIT = _RATE_LIMITS["report"]
CHAT_LIMIT = _RATE_LIMITS["chat"]
TTS_LIMIT = _RATE_LIMITS["tts"]
ADMIN_LOGIN_LIMIT = _RATE_LIMITS["admin_login"]

csrf = CSRFProtect()
limiter = Limiter(
    key_func=get_remote_address,
    default_limits=[DEFAULT_LIMIT],
    strategy="fixed-window",
)
