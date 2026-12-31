"""REST endpoint for candidate ranking per job description."""

from __future__ import annotations

import uuid

from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.db.session import get_db
from app.repositories.job_repository import JobRepository
from app.schemas.job import JobListItemResponse, JobRankingResponse, OverallRankingResponse
from app.services.job_service import JobService

router = APIRouter(tags=["jobs"])


@router.get(
    "/rankings",
    response_model=OverallRankingResponse,
    summary="List all ranked candidates with optional case-insensitive job role filter",
)
def get_overall_ranking(
    role: str | None = Query(default=None, description="Optional role title filter."),
    db: Session = Depends(get_db),
) -> OverallRankingResponse:
    """Return all candidates ranked highest score first, grouped by role filter options."""
    return JobService(JobRepository(db)).get_overall_ranking(role=role)


@router.get(
    "/jobs",
    response_model=list[JobListItemResponse],
    summary="List screened job roles with candidate counts for ranking filters",
)
def list_jobs(
    db: Session = Depends(get_db),
) -> list[JobListItemResponse]:
    """Return jobs that have at least one screening, ordered newest activity first."""
    return JobService(JobRepository(db)).list_jobs()


@router.get(
    "/jobs/{job_id}/ranking",
    response_model=JobRankingResponse,
    summary="Rank all candidates screened against the same job description",
)
def get_job_ranking(
    job_id: uuid.UUID,
    db: Session = Depends(get_db),
) -> JobRankingResponse:
    """Return candidates ordered by score descending and fewest unverified quotes ascending."""
    return JobService(JobRepository(db)).get_ranking(job_id)
