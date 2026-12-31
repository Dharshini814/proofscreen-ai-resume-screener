"""Response schemas for job-level candidate ranking."""

from __future__ import annotations

import uuid
from datetime import datetime

from pydantic import BaseModel


class RankedCandidateResponse(BaseModel):
    """Single candidate row in a ranking table."""

    rank: int
    screening_id: uuid.UUID
    job_id: uuid.UUID
    job_title: str
    resume_filename: str
    score: float
    earned_points: float
    max_points: float
    verdict: str
    met_count: int
    partial_count: int
    missing_count: int
    unverified_quote_count: int
    created_at: datetime


class RoleFilterOptionResponse(BaseModel):
    """Distinct case-insensitive job role option for the global ranking filter."""

    role_key: str
    role_label: str
    candidate_count: int
    top_score: float


class OverallRankingResponse(BaseModel):
    """All ranked candidates optionally filtered by job role name."""

    selected_role: str | None
    available_roles: list[RoleFilterOptionResponse]
    total_candidates: int
    candidates: list[RankedCandidateResponse]


class JobListItemResponse(BaseModel):
    """Summary of a screened job role used to populate the ranking filter."""

    id: uuid.UUID
    title: str
    candidate_count: int
    top_score: float
    latest_screened_at: datetime


class JobRankingResponse(BaseModel):
    """Ranked list of all candidates screened against the same job description."""

    job_id: uuid.UUID
    job_title: str
    description_text: str
    total_candidates: int
    candidates: list[RankedCandidateResponse]
