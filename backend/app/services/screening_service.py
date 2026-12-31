"""Application service orchestrating PDF validation, redaction, Gemini, scoring, and DB."""

from __future__ import annotations

import logging
import math
import uuid
from decimal import Decimal

from app.core.config import Settings
from app.core.errors import AppError, NotFoundError
from app.models.screening import Screening
from app.repositories.job_repository import JobRepository
from app.repositories.screening_repository import ScreeningRepository
from app.schemas.screening import (
    InterviewQuestionResponse,
    PaginatedScreeningsResponse,
    RequirementResultResponse,
    ScoreBreakdownResponse,
    ScreeningDetailResponse,
    ScreeningJobSummary,
    ScreeningListItemResponse,
    ScreeningResumeSummary,
)
from app.services.gemini_service import GeminiService
from app.services.pdf_service import validate_and_extract_pdf
from app.services.pii_service import redact_pii
from app.services.scoring_service import IMPORTANCE_WEIGHTS, STATUS_CREDITS, score_screening

logger = logging.getLogger(__name__)

MIN_JD_CHARS = 30
MAX_JD_CHARS = 30_000


def _validate_job_description(raw_jd: str) -> str:
    """Validate job description length before spending a Gemini API call."""
    cleaned = raw_jd.strip()
    if len(cleaned) < MIN_JD_CHARS:
        raise AppError(
            f"Please provide a more detailed job description (at least {MIN_JD_CHARS} characters).",
            status_code=400,
            code="invalid_job_description",
        )
    if len(cleaned) > MAX_JD_CHARS:
        raise AppError(
            f"Job description exceeds the {MAX_JD_CHARS:,} character limit.",
            status_code=400,
            code="job_description_too_long",
        )
    return cleaned


def _to_detail_response(screening: Screening) -> ScreeningDetailResponse:
    """Map an eagerly-loaded Screening ORM object to its full API response schema."""
    requirements: list[RequirementResultResponse] = []
    must_have_count = 0
    nice_to_have_count = 0
    met_count = 0
    partial_count = 0
    missing_count = 0

    for req in screening.requirement_results:
        if req.importance == "must_have":
            must_have_count += 1
        else:
            nice_to_have_count += 1

        if req.status == "met":
            met_count += 1
        elif req.status == "partial":
            partial_count += 1
        else:
            missing_count += 1

        weighted_points = float((Decimal(req.weight) * req.credit).quantize(Decimal("0.01")))
        requirements.append(
            RequirementResultResponse(
                id=req.id,
                requirement_text=req.requirement_text,
                importance=req.importance,  # type: ignore[arg-type]
                status=req.status,  # type: ignore[arg-type]
                weight=req.weight,
                credit=float(req.credit),
                weighted_points=weighted_points,
                evidence_quote=req.evidence_quote,
                quote_verified=req.quote_verified,
                reasoning=req.reasoning,
                sort_order=req.sort_order,
            )
        )

    breakdown = ScoreBreakdownResponse(
        must_have_weight=IMPORTANCE_WEIGHTS["must_have"],
        nice_to_have_weight=IMPORTANCE_WEIGHTS["nice_to_have"],
        met_credit=float(STATUS_CREDITS["met"]),
        partial_credit=float(STATUS_CREDITS["partial"]),
        missing_credit=float(STATUS_CREDITS["missing"]),
        total_requirements=len(requirements),
        must_have_count=must_have_count,
        nice_to_have_count=nice_to_have_count,
        met_count=met_count,
        partial_count=partial_count,
        missing_count=missing_count,
        earned_points=float(screening.earned_points),
        max_points=float(screening.max_points),
        score=float(screening.score),
        unverified_quote_count=screening.unverified_quote_count,
    )

    return ScreeningDetailResponse(
        id=screening.id,
        job=ScreeningJobSummary(
            id=screening.job.id,
            title=screening.job.title,
            description_text=screening.job.description_text,
        ),
        resume=ScreeningResumeSummary(
            id=screening.resume.id,
            filename=screening.resume.filename,
            file_size_bytes=screening.resume.file_size_bytes,
            redaction_summary=screening.resume.redaction_summary,
        ),
        score=float(screening.score),
        earned_points=float(screening.earned_points),
        max_points=float(screening.max_points),
        verdict=screening.verdict,
        summary_reasoning=screening.summary_reasoning,
        strengths=list(screening.strengths),
        gaps=list(screening.gaps),
        interview_questions=[
            InterviewQuestionResponse.model_validate(q) for q in screening.interview_questions
        ],
        model_name=screening.model_name,
        unverified_quote_count=screening.unverified_quote_count,
        breakdown=breakdown,
        requirements=requirements,
        created_at=screening.created_at,
    )


class ScreeningService:
    """Coordinates end-to-end resume screening, retrieval, pagination, and deletion."""

    def __init__(
        self,
        *,
        job_repo: JobRepository,
        screening_repo: ScreeningRepository,
        gemini_service: GeminiService,
        settings: Settings,
    ) -> None:
        self._job_repo = job_repo
        self._screening_repo = screening_repo
        self._gemini = gemini_service
        self._settings = settings

    def create_screening(
        self,
        *,
        file_bytes: bytes,
        filename: str | None,
        content_type: str | None,
        job_description: str,
        job_title: str | None = None,
    ) -> ScreeningDetailResponse:
        """Execute full screening pipeline: validate -> redact -> judge -> score -> persist."""
        cleaned_jd = _validate_job_description(job_description)

        extracted_pdf = validate_and_extract_pdf(
            file_bytes,
            filename=filename,
            content_type=content_type,
            max_size_bytes=self._settings.max_upload_size_bytes,
        )
        redaction = redact_pii(extracted_pdf.extracted_text)

        llm_output = self._gemini.evaluate_resume(
            job_description=cleaned_jd,
            redacted_resume_text=redaction.redacted_text,
        )

        # Verify quotes against the exact redacted text the LLM inspected.
        scored = score_screening(
            llm_output=llm_output,
            source_resume_text=redaction.redacted_text,
        )

        resolved_title = (job_title or "").strip() or llm_output.inferred_job_title
        job = self._job_repo.get_or_create(title=resolved_title, description_text=cleaned_jd)

        screening = self._screening_repo.create_with_results(
            job=job,
            pdf=extracted_pdf,
            redaction=redaction,
            scored=scored,
            summary_reasoning=llm_output.summary_reasoning,
            strengths=llm_output.strengths,
            gaps=llm_output.gaps,
            interview_questions=[q.model_dump() for q in llm_output.interview_questions],
            model_name=self._settings.gemini_model,
        )

        logger.info(
            "Created screening id=%s job_id=%s score=%s unverified_quotes=%d.",
            screening.id,
            job.id,
            scored.score,
            scored.unverified_quote_count,
        )
        return _to_detail_response(screening)

    def get_screening(self, screening_id: uuid.UUID) -> ScreeningDetailResponse:
        """Retrieve a single screening result or raise 404."""
        screening = self._screening_repo.get_by_id(screening_id)
        if screening is None:
            raise NotFoundError("Screening not found.")
        return _to_detail_response(screening)

    def list_screenings(self, *, page: int, page_size: int) -> PaginatedScreeningsResponse:
        """Return paginated screening history without loading PDF blobs or full texts."""
        rows, total = self._screening_repo.list_paginated(page=page, page_size=page_size)
        total_pages = math.ceil(total / page_size) if total > 0 else 0
        items = [
            ScreeningListItemResponse(
                id=row.id,
                job_id=row.job_id,
                job_title=row.job.title,
                resume_filename=row.resume.filename,
                score=float(row.score),
                verdict=row.verdict,
                unverified_quote_count=row.unverified_quote_count,
                created_at=row.created_at,
            )
            for row in rows
        ]
        return PaginatedScreeningsResponse(
            items=items,
            total=total,
            page=page,
            page_size=page_size,
            total_pages=total_pages,
        )

    def get_resume_pdf(self, screening_id: uuid.UUID) -> tuple[bytes, str]:
        """Return stored PDF bytes and sanitized filename for inline preview, or raise 404."""
        result = self._screening_repo.get_resume_pdf(screening_id)
        if result is None:
            raise NotFoundError("Screening or resume PDF not found.")
        return result

    def delete_screening(self, screening_id: uuid.UUID) -> None:
        """Delete a screening and orphaned records, or raise 404 if absent."""
        deleted = self._screening_repo.delete_by_id(screening_id)
        if not deleted:
            raise NotFoundError("Screening not found.")
        logger.info("Deleted screening id=%s.", screening_id)
