"""Per-requirement evidence judgement ORM model."""

from __future__ import annotations

import uuid
from decimal import Decimal
from enum import StrEnum
from typing import TYPE_CHECKING

from sqlalchemy import (
    Boolean,
    CheckConstraint,
    ForeignKey,
    Index,
    Integer,
    Numeric,
    String,
    Text,
    Uuid,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base, TimestampMixin, UUIDPrimaryKeyMixin

if TYPE_CHECKING:
    from app.models.screening import Screening


class RequirementImportance(StrEnum):
    """Relative weight category for a job requirement."""

    MUST_HAVE = "must_have"
    NICE_TO_HAVE = "nice_to_have"


class RequirementStatus(StrEnum):
    """Evidence-backed judgement for how well the resume satisfies a requirement."""

    MET = "met"
    PARTIAL = "partial"
    MISSING = "missing"


class RequirementResult(UUIDPrimaryKeyMixin, TimestampMixin, Base):
    """Stores a single extracted job requirement, its judgement, and quote verification."""

    __tablename__ = "requirement_results"
    __table_args__ = (
        CheckConstraint(
            "importance IN ('must_have', 'nice_to_have')",
            name="ck_req_results_importance_valid",
        ),
        CheckConstraint(
            "status IN ('met', 'partial', 'missing')",
            name="ck_req_results_status_valid",
        ),
        CheckConstraint("weight IN (1, 3)", name="ck_req_results_weight_valid"),
        CheckConstraint("credit IN (0, 0.5, 1)", name="ck_req_results_credit_valid"),
        Index("ix_requirement_results_screening_sort", "screening_id", "sort_order"),
    )

    screening_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("screenings.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    requirement_text: Mapped[str] = mapped_column(Text, nullable=False)
    # Using VARCHAR + CHECK constraints avoids locking Postgres ENUM ALTER TYPE migrations.
    importance: Mapped[str] = mapped_column(String(20), nullable=False)
    status: Mapped[str] = mapped_column(String(20), nullable=False)
    weight: Mapped[int] = mapped_column(Integer, nullable=False)
    credit: Mapped[Decimal] = mapped_column(Numeric(3, 2), nullable=False)
    evidence_quote: Mapped[str | None] = mapped_column(Text, nullable=True)
    quote_verified: Mapped[bool] = mapped_column(
        Boolean, nullable=False, default=False, server_default="false"
    )
    reasoning: Mapped[str] = mapped_column(Text, nullable=False)
    sort_order: Mapped[int] = mapped_column(Integer, nullable=False, default=0, server_default="0")

    screening: Mapped[Screening] = relationship(back_populates="requirement_results")
