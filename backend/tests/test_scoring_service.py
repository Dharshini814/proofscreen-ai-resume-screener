"""Unit tests for deterministic weighted scoring and evidence-quote verification."""

from __future__ import annotations

from decimal import Decimal

from app.schemas.llm import LLMRequirementJudgement, LLMScreeningOutput
from app.services.scoring_service import score_screening, verify_evidence_quote


def test_uses_gemini_match_score_and_computes_point_breakdown() -> None:
    resume_text = (
        "Built REST APIs using Python and FastAPI for 4 years. "
        "Deployed services with Docker containers. "
        "Managed PostgreSQL databases in production."
    )
    llm_output = LLMScreeningOutput(
        match_score=72,
        inferred_job_title="Backend Engineer",
        summary_reasoning="Strong backend match with minor container orchestration gap.",
        strengths=["FastAPI APIs", "PostgreSQL"],
        gaps=["Kubernetes"],
        requirements=[
            LLMRequirementJudgement(
                requirement_text="Python and FastAPI experience",
                importance="must_have",  # weight 3 * credit 1 = 3
                status="met",
                evidence_quote="Built REST APIs using Python and FastAPI for 4 years.",
                reasoning="Direct experience shown.",
            ),
            LLMRequirementJudgement(
                requirement_text="Docker and Kubernetes",
                importance="must_have",  # weight 3 * credit 0.5 = 1.5
                status="partial",
                evidence_quote="Deployed services with Docker containers.",
                reasoning="Docker listed, Kubernetes not mentioned.",
            ),
            LLMRequirementJudgement(
                requirement_text="GraphQL experience",
                importance="nice_to_have",  # weight 1 * credit 0 = 0
                status="missing",
                evidence_quote=None,
                reasoning="No GraphQL evidence found.",
            ),
        ],
    )

    scored = score_screening(llm_output=llm_output, source_resume_text=resume_text)
    # Primary score comes directly from Gemini (72%), while requirement points remain 4.5 / 7.
    assert scored.score == Decimal("72.00")
    assert scored.earned_points == Decimal("4.50")
    assert scored.max_points == Decimal("7.00")
    assert scored.verdict == "Good Match"
    assert scored.unverified_quote_count == 0


def test_hallucinated_and_missing_quotes_are_flagged() -> None:
    resume_text = "Worked on Python data pipelines using pandas and SQL."
    llm_output = LLMScreeningOutput(
        match_score=55,
        inferred_job_title="Data Engineer",
        summary_reasoning="Two requirements have unverified quotes.",
        strengths=["Python"],
        gaps=["Spark"],
        requirements=[
            LLMRequirementJudgement(
                requirement_text="Apache Spark",
                importance="must_have",
                status="met",
                evidence_quote="Led petabyte-scale Apache Spark clusters at scale",
                reasoning="Hallucinated quote.",
            ),
            LLMRequirementJudgement(
                requirement_text="SQL",
                importance="nice_to_have",
                status="partial",
                evidence_quote=None,
                reasoning="No quote attached.",
            ),
        ],
    )

    scored = score_screening(llm_output=llm_output, source_resume_text=resume_text)
    assert scored.unverified_quote_count == 2
    assert scored.requirements[0].quote_verified is False
    assert scored.requirements[1].quote_verified is False


def test_verify_evidence_quote_normalizes_whitespace_and_smart_quotes() -> None:
    source = "Led a cross\u2013functional team building “scalable”\nFastAPI   services."
    assert verify_evidence_quote(
        status="met",
        quote='cross-functional team building "scalable" FastAPI services.',
        source_text=source,
    )
    assert verify_evidence_quote(status="missing", quote=None, source_text=source)
    assert not verify_evidence_quote(status="met", quote="hi", source_text=source)
