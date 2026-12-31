"""Repository for Screenings, Resumes, and RequirementResults without N+1 queries."""

from __future__ import annotations

import uuid

from sqlalchemy import delete, func, select
from sqlalchemy.orm import Session, joinedload, selectinload

from app.models.job import Job
from app.models.requirement_result import RequirementResult
from app.models.resume import Resume
from app.models.screening import Screening
from app.services.pdf_service import ExtractedPDF
from app.services.pii_service import RedactionResult
from app.services.scoring_service import ScoredScreening


class ScreeningRepository:
    """Encapsulates all screening persistence with eager loading and deferred blobs."""

    def __init__(self, db: Session) -> None:
        self._db = db

    def create_with_results(
        self,
        *,
        job: Job,
        pdf: ExtractedPDF,
        redaction: RedactionResult,
        scored: ScoredScreening,
        summary_reasoning: str,
        strengths: list[str],
        gaps: list[str],
        model_name: str,
        interview_questions: list[dict[str, object]] | None = None,
    ) -> Screening:
        """Persist Resume, Screening, and all RequirementResults in one atomic commit."""
        resume = Resume(
            filename=pdf.filename,
            content_type=pdf.content_type,
            file_size_bytes=pdf.file_size_bytes,
            pdf_bytes=pdf.pdf_bytes,
            extracted_text=pdf.extracted_text,
            redacted_text=redaction.redacted_text,
            redaction_summary=redaction.summary,
        )
        self._db.add(resume)
        self._db.flush()

        screening = Screening(
            job_id=job.id,
            resume_id=resume.id,
            score=scored.score,
            earned_points=scored.earned_points,
            max_points=scored.max_points,
            verdict=scored.verdict,
            summary_reasoning=summary_reasoning,
            strengths=strengths,
            gaps=gaps,
            interview_questions=interview_questions or [],
            model_name=model_name,
            unverified_quote_count=scored.unverified_quote_count,
        )
        self._db.add(screening)
        self._db.flush()

        for item in scored.requirements:
            self._db.add(
                RequirementResult(
                    screening_id=screening.id,
                    requirement_text=item.requirement_text,
                    importance=item.importance,
                    status=item.status,
                    weight=item.weight,
                    credit=item.credit,
                    evidence_quote=item.evidence_quote,
                    quote_verified=item.quote_verified,
                    reasoning=item.reasoning,
                    sort_order=item.sort_order,
                )
            )

        self._db.commit()
        loaded = self.get_by_id(screening.id)
        if loaded is None:  # pragma: no cover - defensive invariant
            raise RuntimeError("Saved screening could not be reloaded.")
        return loaded

    def get_by_id(self, screening_id: uuid.UUID) -> Screening | None:
        """Fetch a screening with job, safe resume metadata, and ordered requirements."""
        stmt = (
            select(Screening)
            .where(Screening.id == screening_id)
            .options(
                joinedload(Screening.job),
                joinedload(Screening.resume)
                .defer(Resume.pdf_bytes)
                .defer(Resume.extracted_text)
                .defer(Resume.redacted_text),
                selectinload(Screening.requirement_results),
            )
        )
        return self._db.execute(stmt).scalar_one_or_none()

    def list_paginated(self, *, page: int, page_size: int) -> tuple[list[Screening], int]:
        """Return a page of screening summaries plus total count in two efficient queries."""
        total_stmt = select(func.count(Screening.id))
        total = int(self._db.execute(total_stmt).scalar_one())

        offset = (page - 1) * page_size
        items_stmt = (
            select(Screening)
            .options(
                joinedload(Screening.job).defer(Job.description_text),
                joinedload(Screening.resume)
                .defer(Resume.pdf_bytes)
                .defer(Resume.extracted_text)
                .defer(Resume.redacted_text),
            )
            .order_by(Screening.created_at.desc(), Screening.id.desc())
            .offset(offset)
            .limit(page_size)
        )
        items = list(self._db.execute(items_stmt).scalars().all())
        return items, total

    def get_resume_pdf(self, screening_id: uuid.UUID) -> tuple[bytes, str] | None:
        """Fetch raw PDF bytes and safe filename for a screening without loading other columns."""
        stmt = (
            select(Resume.pdf_bytes, Resume.filename)
            .join(Screening, Screening.resume_id == Resume.id)
            .where(Screening.id == screening_id)
        )
        row = self._db.execute(stmt).one_or_none()
        if row is None:
            return None
        pdf_bytes, filename = row
        return bytes(pdf_bytes), str(filename)

    def delete_by_id(self, screening_id: uuid.UUID) -> bool:
        """Delete a screening and clean up orphaned resume/job rows in one transaction."""
        row = self._db.execute(
            select(Screening.id, Screening.job_id, Screening.resume_id).where(
                Screening.id == screening_id
            )
        ).one_or_none()
        if row is None:
            return False

        _, job_id, resume_id = row
        self._db.execute(delete(Screening).where(Screening.id == screening_id))
        self._db.flush()

        # Remove the resume if no other screening references it.
        resume_refs = int(
            self._db.execute(
                select(func.count(Screening.id)).where(Screening.resume_id == resume_id)
            ).scalar_one()
        )
        if resume_refs == 0:
            self._db.execute(delete(Resume).where(Resume.id == resume_id))

        # Remove the job once its last candidate screening is deleted.
        job_refs = int(
            self._db.execute(
                select(func.count(Screening.id)).where(Screening.job_id == job_id)
            ).scalar_one()
        )
        if job_refs == 0:
            self._db.execute(delete(Job).where(Job.id == job_id))

        self._db.commit()
        return True
