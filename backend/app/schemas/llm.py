"""Pydantic v2 schemas defining and validating Gemini's structured JSON output."""

from __future__ import annotations

from typing import Literal

from pydantic import BaseModel, Field, field_validator

# ---------------------------------------------------------------------------
# Clean wire schemas sent to Gemini's response_schema (no min/max length
# constraints, which trigger 400 INVALID_ARGUMENT on Gemini OpenAPI schemas).
# Strict validation runs post-generation using LLMScreeningOutput below.
# ---------------------------------------------------------------------------


class GeminiRequirementSchema(BaseModel):
    """Constraint-free requirement schema accepted by Gemini response_schema."""

    requirement_text: str
    importance: Literal["must_have", "nice_to_have"]
    status: Literal["met", "partial", "missing"]
    evidence_quote: str | None = None
    reasoning: str


class GeminiInterviewQuestionSchema(BaseModel):
    """Constraint-free interview question schema accepted by Gemini response_schema."""

    target_gap: str
    question: str
    what_to_listen_for: str
    difficulty: Literal["foundational", "intermediate", "deep_dive"]


class GeminiScreeningSchema(BaseModel):
    """Constraint-free root schema sent to Gemini structured JSON generation."""

    match_score: int
    inferred_job_title: str
    summary_reasoning: str
    strengths: list[str]
    gaps: list[str]
    requirements: list[GeminiRequirementSchema]
    interview_questions: list[GeminiInterviewQuestionSchema]


# ---------------------------------------------------------------------------
# Strict application-level validation schemas applied to Gemini's JSON output.
# ---------------------------------------------------------------------------


class LLMRequirementJudgement(BaseModel):
    """Single job requirement extracted and evaluated against the redacted resume."""

    requirement_text: str = Field(
        min_length=3,
        max_length=400,
        description="A concise, single requirement extracted from the job description.",
    )
    importance: Literal["must_have", "nice_to_have"] = Field(
        description="Whether the requirement is essential (must_have) or preferred (nice_to_have)."
    )
    status: Literal["met", "partial", "missing"] = Field(
        description="How well the resume supports this requirement."
    )
    evidence_quote: str | None = Field(
        default=None,
        max_length=600,
        description=(
            "Exact verbatim excerpt from <resume> supporting met/partial status. "
            "Must be null when status is missing."
        ),
    )
    reasoning: str = Field(
        min_length=3,
        max_length=600,
        description="Brief factual justification for the judgement.",
    )

    @field_validator("requirement_text", "reasoning")
    @classmethod
    def strip_required_text(cls, value: str) -> str:
        """Trim surrounding whitespace and reject blank values."""
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("Field cannot be blank.")
        return cleaned

    @field_validator("evidence_quote")
    @classmethod
    def normalize_optional_quote(cls, value: str | None) -> str | None:
        """Convert whitespace-only quotes to None for consistent handling."""
        if value is None:
            return None
        cleaned = value.strip()
        return cleaned or None


class LLMInterviewQuestion(BaseModel):
    """Targeted interview question generated from a candidate's skill gap."""

    target_gap: str = Field(
        min_length=2,
        max_length=200,
        description="The specific missing or partial requirement this question probes.",
    )
    question: str = Field(
        min_length=10,
        max_length=500,
        description="Clear, practical, bias-free interview question for the candidate.",
    )
    what_to_listen_for: str = Field(
        min_length=5,
        max_length=400,
        description="Concise signals indicating a strong versus weak answer.",
    )
    difficulty: Literal["foundational", "intermediate", "deep_dive"] = Field(
        default="intermediate",
        description="Expected depth of the interview question.",
    )

    @field_validator("target_gap", "question", "what_to_listen_for")
    @classmethod
    def strip_fields(cls, value: str) -> str:
        """Trim whitespace and reject blank text."""
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("Field cannot be blank.")
        return cleaned


class LLMScreeningOutput(BaseModel):
    """Complete structured evaluation returned by Gemini, including its 0-100 match score."""

    match_score: int = Field(
        ge=0,
        le=100,
        description="Overall candidate-to-job match score (0 to 100) based on resume evidence.",
    )
    inferred_job_title: str = Field(
        min_length=2,
        max_length=120,
        description="Short role title extracted from the job description.",
    )
    summary_reasoning: str = Field(
        min_length=10,
        max_length=1500,
        description="2-4 neutral sentences summarizing overall fit.",
    )
    strengths: list[str] = Field(
        default_factory=list,
        max_length=8,
        description="Key candidate strengths supported by the resume.",
    )
    gaps: list[str] = Field(
        default_factory=list,
        max_length=8,
        description="Notable missing or partial requirements compared to the job description.",
    )
    requirements: list[LLMRequirementJudgement] = Field(
        min_length=1,
        max_length=30,
        description="Extracted job requirements with status, exact quote, and reasoning.",
    )
    interview_questions: list[LLMInterviewQuestion] = Field(
        default_factory=list,
        max_length=6,
        description="3 to 5 targeted interview questions based on the identified skill gaps.",
    )

    @field_validator("strengths", "gaps")
    @classmethod
    def clean_bullet_lists(cls, items: list[str]) -> list[str]:
        """Strip whitespace and drop empty bullet entries."""
        return [item.strip() for item in items if item and item.strip()]
