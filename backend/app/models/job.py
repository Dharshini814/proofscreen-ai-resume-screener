"""Job description ORM model."""

from __future__ import annotations

from typing import TYPE_CHECKING

from sqlalchemy import String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base, TimestampMixin, UUIDPrimaryKeyMixin

if TYPE_CHECKING:
    from app.models.screening import Screening


class Job(UUIDPrimaryKeyMixin, TimestampMixin, Base):
    """Stores a normalized job description so repeated screenings group for ranking."""

    __tablename__ = "jobs"

    title: Mapped[str] = mapped_column(String(200), nullable=False)
    description_text: Mapped[str] = mapped_column(Text, nullable=False)
    # SHA-256 hash of normalized JD text groups candidates screened against the same job.
    description_hash: Mapped[str] = mapped_column(
        String(64), nullable=False, unique=True, index=True
    )

    screenings: Mapped[list[Screening]] = relationship(
        back_populates="job",
        cascade="all, delete-orphan",
        passive_deletes=True,
    )
