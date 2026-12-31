"""API response schemas for screening results and paginated history."""

from __future__ import annotations

import uuid
from datetime import datetime
from typing import Literal

from pydantic import BaseModel, Field


class InterviewQuestionResponse(BaseModel):
    """Targeted interview question generated from an identified skill gap."""

    target_gap: str
    question: str
    what_to_listen_for: str
    difficulty: Literal["foundational", "intermediate", "deep_dive"] = "intermediate"


class RequirementResultResponse(BaseModel):
    """Single requirement judgement enriched with backend weight and verification flag."""

    id: uuid.UUID
    requirement_text: str
    importance: Literal["must_have", "nice_to_have"]
    status: Literal["met", "partial", "missing"]
    weight: int
    credit: float
    weighted_points: float
    evidence_quote: str | None
    quote_verified: bool
    reasoning: str
    sort_order: int


class ScoreBreakdownResponse(BaseModel):
    """Transparent arithmetic breakdown showing how Python calculated the score."""

    must_have_weight: int
    nice_to_have_weight: int
    met_credit: float
    partial_credit: float
    missing_credit: float
    total_requirements: int
    must_have_count: int
    nice_to_have_count: int
    met_count: int
    partial_count: int
    missing_count: int
    earned_points: float
    max_points: float
    score: float
    unverified_quote_count: int


class ScreeningJobSummary(BaseModel):
    """Job metadata attached to a screening result."""

    id: uuid.UUID
    title: str
    description_text: str


class ScreeningResumeSummary(BaseModel):
    """Safe resume metadata (excludes PDF bytes and raw text)."""

    id: uuid.UUID
    filename: str
    file_size_bytes: int
    redaction_summary: dict[str, int] = Field(default_factory=dict)


class ScreeningDetailResponse(BaseModel):
    """Full screening result returned by POST and GET /api/v1/screenings/{id}."""

    id: uuid.UUID
    job: ScreeningJobSummary
    resume: ScreeningResumeSummary
    score: float
    earned_points: float
    max_points: float
    verdict: str
    summary_reasoning: str
    strengths: list[str]
    gaps: list[str]
    interview_questions: list[InterviewQuestionResponse] = Field(default_factory=list)
    model_name: str
    unverified_quote_count: int
    breakdown: ScoreBreakdownResponse
    requirements: list[RequirementResultResponse]
    created_at: datetime


class ScreeningListItemResponse(BaseModel):
    """Lightweight summary row for paginated GET /api/v1/screenings history."""

    id: uuid.UUID
    job_id: uuid.UUID
    job_title: str
    resume_filename: str
    score: float
    verdict: str
    unverified_quote_count: int
    created_at: datetime


class PaginatedScreeningsResponse(BaseModel):
    """Paginated wrapper for screening history."""

    items: list[ScreeningListItemResponse]
    total: int
    page: int
    page_size: int
    total_pages: int
