"""Deterministic weighted scoring and evidence-quote verification service."""

from __future__ import annotations

import re
from dataclasses import dataclass
from decimal import ROUND_HALF_UP, Decimal

from app.schemas.llm import LLMScreeningOutput

# Explicit transparent rubric weights mandated by product spec.
IMPORTANCE_WEIGHTS: dict[str, int] = {
    "must_have": 3,
    "nice_to_have": 1,
}

STATUS_CREDITS: dict[str, Decimal] = {
    "met": Decimal("1"),
    "partial": Decimal("0.5"),
    "missing": Decimal("0"),
}

MIN_QUOTE_VERIFY_CHARS = 3

_NORMALIZE_PUNCT_MAP = str.maketrans(
    {
        "\u2018": "'",
        "\u2019": "'",
        "\u201c": '"',
        "\u201d": '"',
        "\u2013": "-",
        "\u2014": "-",
        "\u2212": "-",
        "\u00a0": " ",
        "\ufb00": "ff",
        "\ufb01": "fi",
        "\ufb02": "fl",
        "\ufb03": "ffi",
        "\ufb04": "ffl",
    }
)
_WHITESPACE_RE = re.compile(r"\s+")


@dataclass(frozen=True, slots=True)
class ScoredRequirement:
    """Single requirement annotated with deterministic weight, credit, and verification."""

    requirement_text: str
    importance: str
    status: str
    weight: int
    credit: Decimal
    evidence_quote: str | None
    quote_verified: bool
    reasoning: str
    sort_order: int


@dataclass(frozen=True, slots=True)
class ScoredScreening:
    """Aggregated deterministic evaluation computed purely in Python."""

    requirements: list[ScoredRequirement]
    earned_points: Decimal
    max_points: Decimal
    score: Decimal
    verdict: str
    unverified_quote_count: int


def normalize_for_quote_match(text: str) -> str:
    """Normalize typography and whitespace so verbatim PDF quotes match reliably."""
    normalized = text.translate(_NORMALIZE_PUNCT_MAP)
    # Strip outer quote wrappers the model occasionally adds around an excerpt.
    normalized = _WHITESPACE_RE.sub(" ", normalized).strip().casefold()
    return normalized.strip("\"' ")


def verify_evidence_quote(*, status: str, quote: str | None, source_text: str) -> bool:
    """Verify that a claimed supporting quote genuinely exists in the resume text.

    - For `missing` status with no quote: returns True (nothing fabricated).
    - For `met` or `partial` status: requires a non-trivial quote that appears
      verbatim (after whitespace/typography normalization) in the redacted text
      actually shown to the LLM.
    """
    if status == "missing":
        if quote is None:
            return True
        # If the model still attached a quote for a missing item, verify it too.
        normalized_quote = normalize_for_quote_match(quote)
        return (
            len(normalized_quote) >= MIN_QUOTE_VERIFY_CHARS
            and normalized_quote in normalize_for_quote_match(source_text)
        )

    if quote is None:
        return False

    normalized_quote = normalize_for_quote_match(quote)
    if len(normalized_quote) < MIN_QUOTE_VERIFY_CHARS:
        return False

    return normalized_quote in normalize_for_quote_match(source_text)


def derive_verdict(score: Decimal) -> str:
    """Map numeric score (0-100) to a concise, calm recruiter verdict label."""
    if score >= Decimal("80"):
        return "Strong Match"
    if score >= Decimal("60"):
        return "Good Match"
    if score >= Decimal("40"):
        return "Partial Match"
    return "Weak Match"


def score_screening(
    *,
    llm_output: LLMScreeningOutput,
    source_resume_text: str,
) -> ScoredScreening:
    """Apply Gemini's match_score, compute supporting point breakdown, and verify every quote."""
    scored_items: list[ScoredRequirement] = []
    earned = Decimal("0")
    max_possible = Decimal("0")
    unverified_count = 0

    for idx, req in enumerate(llm_output.requirements):
        weight = IMPORTANCE_WEIGHTS[req.importance]
        credit = STATUS_CREDITS[req.status]
        quote_verified = verify_evidence_quote(
            status=req.status,
            quote=req.evidence_quote,
            source_text=source_resume_text,
        )
        if not quote_verified:
            unverified_count += 1

        max_possible += Decimal(weight)
        earned += Decimal(weight) * credit

        scored_items.append(
            ScoredRequirement(
                requirement_text=req.requirement_text,
                importance=req.importance,
                status=req.status,
                weight=weight,
                credit=credit,
                evidence_quote=req.evidence_quote,
                quote_verified=quote_verified,
                reasoning=req.reasoning,
                sort_order=idx,
            )
        )

    # Primary score comes directly from Gemini (validated 0-100 by LLMScreeningOutput).
    score = Decimal(llm_output.match_score).quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)

    return ScoredScreening(
        requirements=scored_items,
        earned_points=earned.quantize(Decimal("0.01"), rounding=ROUND_HALF_UP),
        max_points=max_possible.quantize(Decimal("0.01"), rounding=ROUND_HALF_UP),
        score=score,
        verdict=derive_verdict(score),
        unverified_quote_count=unverified_count,
    )
