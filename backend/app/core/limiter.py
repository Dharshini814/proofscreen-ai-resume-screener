"""Rate limiting setup using slowapi to protect upload and LLM endpoints."""

from __future__ import annotations

from slowapi import Limiter
from slowapi.util import get_remote_address

from app.core.config import get_settings

limiter = Limiter(key_func=get_remote_address, headers_enabled=False)


def get_screening_rate_limit() -> str:
    """Return configured rate limit string for POST /api/v1/screenings."""
    return get_settings().rate_limit_screenings
