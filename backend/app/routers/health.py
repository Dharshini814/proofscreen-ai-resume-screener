"""Health check endpoint."""

from __future__ import annotations

from fastapi import APIRouter, Depends, Response, status
from sqlalchemy.orm import Session

from app.core.config import Settings, get_settings
from app.db.session import get_db
from app.repositories.health_repository import HealthRepository
from app.schemas.health import HealthResponse
from app.services.health_service import HealthService

router = APIRouter(tags=["health"])


@router.get("/health", response_model=HealthResponse, summary="Service and database health check")
def get_health(
    response: Response,
    db: Session = Depends(get_db),
    settings: Settings = Depends(get_settings),
) -> HealthResponse:
    """Return 200 when DB is reachable and 503 when degraded for uptime probes."""
    result = HealthService(HealthRepository(db), settings).check()
    if result.database != "connected":
        response.status_code = status.HTTP_503_SERVICE_UNAVAILABLE
    return result
