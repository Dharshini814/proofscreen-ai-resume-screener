"""Screening result ORM model linking a job and a resume."""

from __future__ import annotations

import uuid
from decimal import Decimal
from typing import TYPE_CHECKING, Any

from sqlalchemy import CheckConstraint, ForeignKey, Index, Integer, Numeric, String, Text, Uuid
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base, JSONType, TimestampMixin, UUIDPrimaryKeyMixin

if TYPE_CHECKING:
    from app.models.job import Job
    from app.models.requirement_result import RequirementResult
    from app.models.resume import Resume


class Screening(UUIDPrimaryKeyMixin, TimestampMixin, Base):
    """Stores the explainable match result computed from per-requirement judgements."""

    __tablename__ = "screenings"
    __table_args__ = (
        CheckConstraint("score >= 0 AND score <= 100", name="ck_screenings_score_range"),
        CheckConstraint("earned_points >= 0", name="ck_screenings_earned_nonneg"),
        CheckConstraint("max_points >= 0", name="ck_screenings_max_nonneg"),
        CheckConstraint("unverified_quote_count >= 0", name="ck_screenings_unverified_nonneg"),
        Index("ix_screenings_job_score_created", "job_id", "score", "created_at"),
    )

    job_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("jobs.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    resume_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("resumes.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )

    score: Mapped[Decimal] = mapped_column(Numeric(5, 2), nullable=False, index=True)
    earned_points: Mapped[Decimal] = mapped_column(Numeric(6, 2), nullable=False)
    max_points: Mapped[Decimal] = mapped_column(Numeric(6, 2), nullable=False)

    verdict: Mapped[str] = mapped_column(String(120), nullable=False)
    summary_reasoning: Mapped[str] = mapped_column(Text, nullable=False)
    strengths: Mapped[list[str]] = mapped_column(JSONType, nullable=False, default=list)
    gaps: Mapped[list[str]] = mapped_column(JSONType, nullable=False, default=list)
    interview_questions: Mapped[list[dict[str, Any]]] = mapped_column(
        JSONType, nullable=False, default=list
    )

    model_name: Mapped[str] = mapped_column(String(120), nullable=False)
    unverified_quote_count: Mapped[int] = mapped_column(
        Integer, nullable=False, default=0, server_default="0"
    )

    job: Mapped[Job] = relationship(back_populates="screenings")
    resume: Mapped[Resume] = relationship(back_populates="screenings")
    requirement_results: Mapped[list[RequirementResult]] = relationship(
        back_populates="screening",
        cascade="all, delete-orphan",
        passive_deletes=True,
        order_by="RequirementResult.sort_order",
    )
