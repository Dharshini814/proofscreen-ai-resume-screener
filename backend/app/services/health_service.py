"""Health check service combining app config and database status."""

from __future__ import annotations

import logging

from sqlalchemy.exc import SQLAlchemyError

from app.core.config import Settings
from app.repositories.health_repository import HealthRepository
from app.schemas.health import HealthResponse

logger = logging.getLogger(__name__)


class HealthService:
    """Evaluates API and database readiness without leaking secrets."""

    def __init__(self, repository: HealthRepository, settings: Settings) -> None:
        self._repository = repository
        self._settings = settings

    def check(self) -> HealthResponse:
        """Return overall service health and configured model name."""
        db_connected = False
        try:
            db_connected = self._repository.ping()
        except SQLAlchemyError:
            logger.warning("Database health probe failed.")

        return HealthResponse(
            status="ok" if db_connected else "degraded",
            database="connected" if db_connected else "disconnected",
            model=self._settings.gemini_model,
            environment=self._settings.app_env,
        )
