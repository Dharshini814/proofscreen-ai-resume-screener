"""Repository for Job persistence, deduplication by JD hash, and ranking queries."""

from __future__ import annotations

import hashlib
import re
import uuid

from datetime import datetime

from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session, joinedload, selectinload

from app.models.job import Job
from app.models.resume import Resume
from app.models.screening import Screening

_WHITESPACE_RE = re.compile(r"\s+")


def normalize_job_description(description: str) -> str:
    """Normalize whitespace and casing so minor paste differences match the same job."""
    return _WHITESPACE_RE.sub(" ", description).strip().casefold()


def hash_job_description(description: str) -> str:
    """Compute a deterministic SHA-256 hash of a normalized job description."""
    normalized = normalize_job_description(description)
    return hashlib.sha256(normalized.encode("utf-8")).hexdigest()


class JobRepository:
    """Handles Job lookups, deduplication, and N+1-free candidate ranking reads."""

    def __init__(self, db: Session) -> None:
        self._db = db

    def get_by_id(self, job_id: uuid.UUID) -> Job | None:
        """Return a Job by primary key, if present."""
        return self._db.execute(select(Job).where(Job.id == job_id)).scalar_one_or_none()

    def get_by_hash(self, description_hash: str) -> Job | None:
        """Return an existing Job matching the normalized JD hash, if any."""
        stmt = select(Job).where(Job.description_hash == description_hash)
        return self._db.execute(stmt).scalar_one_or_none()

    def get_or_create(self, *, title: str, description_text: str) -> Job:
        """Reuse an existing Job row for identical JDs so candidates group for ranking."""
        jd_hash = hash_job_description(description_text)
        existing = self.get_by_hash(jd_hash)
        if existing is not None:
            return existing

        clean_title = title.strip()[:200] or "Untitled Role"
        job = Job(
            title=clean_title,
            description_text=description_text.strip(),
            description_hash=jd_hash,
        )
        # Use a savepoint so a concurrent duplicate insert rolls back only this insert.
        try:
            with self._db.begin_nested():
                self._db.add(job)
                self._db.flush()
            return job
        except IntegrityError:
            existing = self.get_by_hash(jd_hash)
            if existing is None:
                raise
            return existing

    def list_jobs_with_stats(self) -> list[tuple[Job, int, float, datetime]]:
        """List screened jobs with candidate count, top score, and latest screening date."""
        stmt = (
            select(
                Job,
                func.count(Screening.id).label("candidate_count"),
                func.max(Screening.score).label("top_score"),
                func.max(Screening.created_at).label("latest_screened_at"),
            )
            .join(Screening, Screening.job_id == Job.id)
            .group_by(Job.id)
            .order_by(func.max(Screening.created_at).desc(), Job.created_at.desc())
        )
        rows = self._db.execute(stmt).all()
        return [
            (job, int(count), float(top_score), latest_at)
            for job, count, top_score, latest_at in rows
        ]

    def get_ranked_screenings(self, job_id: uuid.UUID) -> list[Screening]:
        """Fetch all screenings for a job ordered by score desc, fewest unverified quotes asc."""
        stmt = (
            select(Screening)
            .where(Screening.job_id == job_id)
            .options(
                joinedload(Screening.job),
                joinedload(Screening.resume)
                .defer(Resume.pdf_bytes)
                .defer(Resume.extracted_text)
                .defer(Resume.redacted_text),
                selectinload(Screening.requirement_results),
            )
            .order_by(
                Screening.score.desc(),
                Screening.unverified_quote_count.asc(),
                Screening.created_at.desc(),
            )
        )
        return list(self._db.execute(stmt).scalars().all())

    def get_all_ranked_screenings(self, *, role_filter: str | None = None) -> list[Screening]:
        """Fetch all screenings globally (or filtered by case-insensitive role title)."""
        stmt = (
            select(Screening)
            .join(Job, Screening.job_id == Job.id)
            .options(
                joinedload(Screening.job),
                joinedload(Screening.resume)
                .defer(Resume.pdf_bytes)
                .defer(Resume.extracted_text)
                .defer(Resume.redacted_text),
                selectinload(Screening.requirement_results),
            )
            .order_by(
                Screening.score.desc(),
                Screening.unverified_quote_count.asc(),
                Screening.created_at.desc(),
            )
        )
        if role_filter and role_filter.strip():
            normalized_role = role_filter.strip().casefold()
            stmt = stmt.where(func.lower(func.trim(Job.title)) == normalized_role)
        return list(self._db.execute(stmt).scalars().all())

    def list_role_filter_options(self) -> list[tuple[str, str, int, float]]:
        """Group screened jobs by normalized role title so duplicate role names merge cleanly."""
        role_key_expr = func.lower(func.trim(Job.title))
        stmt = (
            select(
                role_key_expr.label("role_key"),
                func.max(Job.title).label("sample_title"),
                func.count(Screening.id).label("candidate_count"),
                func.max(Screening.score).label("top_score"),
            )
            .join(Screening, Screening.job_id == Job.id)
            .group_by(role_key_expr)
            .order_by(func.count(Screening.id).desc(), func.max(Screening.score).desc())
        )
        rows = self._db.execute(stmt).all()
        return [
            (str(role_key), str(sample_title), int(count), float(top_score))
            for role_key, sample_title, count, top_score in rows
        ]
