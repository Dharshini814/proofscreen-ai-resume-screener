"""Repository for lightweight database connectivity checks."""

from __future__ import annotations

from sqlalchemy import text
from sqlalchemy.orm import Session


class HealthRepository:
    """Performs low-cost health probes against PostgreSQL."""

    def __init__(self, db: Session) -> None:
        self._db = db

    def ping(self) -> bool:
        """Return True if the database accepts a trivial query."""
        result = self._db.execute(text("SELECT 1")).scalar_one()
        return result == 1
