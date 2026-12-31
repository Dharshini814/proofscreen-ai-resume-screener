"""Service assembling ranked candidate lists for a job description."""

from __future__ import annotations

import uuid

from app.core.errors import NotFoundError
from app.models.screening import Screening
from app.repositories.job_repository import JobRepository
from app.schemas.job import (
    JobListItemResponse,
    JobRankingResponse,
    OverallRankingResponse,
    RankedCandidateResponse,
    RoleFilterOptionResponse,
)


def _format_role_label(raw_title: str) -> str:
    """Display role names in consistent readable casing without mangling acronyms."""
    cleaned = raw_title.strip()
    if cleaned.islower():
        return cleaned.title()
    return cleaned


def _build_ranked_candidates(screenings: list[Screening]) -> list[RankedCandidateResponse]:
    """Convert ordered Screening rows into ranked response items."""
    candidates: list[RankedCandidateResponse] = []
    for rank, screening in enumerate(screenings, start=1):
        met_count = sum(1 for r in screening.requirement_results if r.status == "met")
        partial_count = sum(1 for r in screening.requirement_results if r.status == "partial")
        missing_count = sum(1 for r in screening.requirement_results if r.status == "missing")
        candidates.append(
            RankedCandidateResponse(
                rank=rank,
                screening_id=screening.id,
                job_id=screening.job_id,
                job_title=_format_role_label(screening.job.title),
                resume_filename=screening.resume.filename,
                score=float(screening.score),
                earned_points=float(screening.earned_points),
                max_points=float(screening.max_points),
                verdict=screening.verdict,
                met_count=met_count,
                partial_count=partial_count,
                missing_count=missing_count,
                unverified_quote_count=screening.unverified_quote_count,
                created_at=screening.created_at,
            )
        )
    return candidates


class JobService:
    """Provides candidate ranking views grouped by normalized job description or role title."""

    def __init__(self, job_repo: JobRepository) -> None:
        self._job_repo = job_repo

    def list_jobs(self) -> list[JobListItemResponse]:
        """Return screened job roles ordered by most recent screening activity."""
        rows = self._job_repo.list_jobs_with_stats()
        return [
            JobListItemResponse(
                id=job.id,
                title=job.title,
                candidate_count=candidate_count,
                top_score=top_score,
                latest_screened_at=latest_screened_at,
            )
            for job, candidate_count, top_score, latest_screened_at in rows
        ]

    def get_overall_ranking(self, *, role: str | None = None) -> OverallRankingResponse:
        """Return all ranked candidates (highest score first), optionally filtered by role."""
        normalized_role = role.strip().casefold() if role and role.strip() else None
        role_rows = self._job_repo.list_role_filter_options()
        available_roles = [
            RoleFilterOptionResponse(
                role_key=role_key,
                role_label=_format_role_label(sample_title),
                candidate_count=count,
                top_score=top_score,
            )
            for role_key, sample_title, count, top_score in role_rows
        ]
        screenings = self._job_repo.get_all_ranked_screenings(role_filter=normalized_role)
        candidates = _build_ranked_candidates(screenings)
        return OverallRankingResponse(
            selected_role=normalized_role,
            available_roles=available_roles,
            total_candidates=len(candidates),
            candidates=candidates,
        )

    def get_ranking(self, job_id: uuid.UUID) -> JobRankingResponse:
        """Return all candidates screened against job_id sorted highest match first."""
        job = self._job_repo.get_by_id(job_id)
        if job is None:
            raise NotFoundError("Job not found.")

        screenings = self._job_repo.get_ranked_screenings(job_id)
        candidates = _build_ranked_candidates(screenings)

        return JobRankingResponse(
            job_id=job.id,
            job_title=job.title,
            description_text=job.description_text,
            total_candidates=len(candidates),
            candidates=candidates,
        )
