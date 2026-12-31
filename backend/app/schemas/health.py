"""Health check response schema."""

from __future__ import annotations

from typing import Literal

from pydantic import BaseModel


class HealthResponse(BaseModel):
    """Response returned by GET /api/v1/health."""

    status: Literal["ok", "degraded"]
    database: Literal["connected", "disconnected"]
    model: str
    environment: str
