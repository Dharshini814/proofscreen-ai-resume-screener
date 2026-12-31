"""ORM model definitions imported here so Alembic discovers all tables."""

from app.models.job import Job
from app.models.requirement_result import (
    RequirementImportance,
    RequirementResult,
    RequirementStatus,
)
from app.models.resume import Resume
from app.models.screening import Screening

__all__ = [
    "Job",
    "RequirementImportance",
    "RequirementResult",
    "RequirementStatus",
    "Resume",
    "Screening",
]
