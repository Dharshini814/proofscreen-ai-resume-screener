"""API endpoint tests covering health, screenings CRUD, quote verification, and ranking."""

from __future__ import annotations

import uuid

from fastapi.testclient import TestClient

from app.schemas.llm import LLMRequirementJudgement, LLMScreeningOutput
from tests.conftest import FakeGeminiService, make_sample_pdf

SAMPLE_JD = (
    "We are hiring a Senior Backend Engineer with strong Python and FastAPI experience, "
    "production PostgreSQL skills, and ideally Kubernetes orchestration knowledge."
)


def test_health_endpoint_reports_connected(client: TestClient) -> None:
    response = client.get("/api/v1/health")
    assert response.status_code == 200
    body = response.json()
    assert body["status"] == "ok"
    assert body["database"] == "connected"
    assert body["model"] == "gemini-3.8-flash"


def test_create_get_list_and_delete_screening_lifecycle(
    client: TestClient,
    fake_gemini: FakeGeminiService,
) -> None:
    pdf_bytes = make_sample_pdf()
    create_resp = client.post(
        "/api/v1/screenings",
        files={"file": ("alex_sample.pdf", pdf_bytes, "application/pdf")},
        data={"job_description": SAMPLE_JD},
    )
    assert create_resp.status_code == 201
    created = create_resp.json()

    # Primary score comes directly from Gemini (84%); point breakdown stays 6 / 7.
    assert created["score"] == 84.0
    assert created["earned_points"] == 6.0
    assert created["max_points"] == 7.0
    assert created["verdict"] == "Strong Match"
    assert created["unverified_quote_count"] == 0
    assert len(created["requirements"]) == 3
    assert len(created["interview_questions"]) == 1

    # Verify PII was redacted BEFORE calling Gemini.
    sent_resume = fake_gemini.calls[0]["redacted_resume_text"]
    assert "alex.sample@example.com" not in sent_resume
    assert "415 555 0100" not in sent_resume
    assert created["resume"]["redaction_summary"]["emails"] == 1

    screening_id = created["id"]

    # Fetch detail
    get_resp = client.get(f"/api/v1/screenings/{screening_id}")
    assert get_resp.status_code == 200
    assert get_resp.json()["id"] == screening_id

    # Fetch stored PDF inline for recruiter preview
    resume_resp = client.get(f"/api/v1/screenings/{screening_id}/resume")
    assert resume_resp.status_code == 200
    assert resume_resp.headers["content-type"] == "application/pdf"
    assert resume_resp.headers["x-content-type-options"] == "nosniff"
    assert "inline;" in resume_resp.headers["content-disposition"]
    assert resume_resp.content.startswith(b"%PDF-")

    # List paginated history
    list_resp = client.get("/api/v1/screenings?page=1&page_size=10")
    assert list_resp.status_code == 200
    history = list_resp.json()
    assert history["total"] == 1
    assert history["items"][0]["id"] == screening_id
    assert "pdf_bytes" not in history["items"][0]

    # Delete screening (and orphaned job/resume)
    del_resp = client.delete(f"/api/v1/screenings/{screening_id}")
    assert del_resp.status_code == 204
    assert client.get(f"/api/v1/screenings/{screening_id}").status_code == 404
    assert client.get(f"/api/v1/jobs/{created['job']['id']}/ranking").status_code == 404


def test_rejects_invalid_pdf_and_short_jd(client: TestClient) -> None:
    bad_pdf = client.post(
        "/api/v1/screenings",
        files={"file": ("fake.pdf", b"not a real pdf", "application/pdf")},
        data={"job_description": SAMPLE_JD},
    )
    assert bad_pdf.status_code == 400
    assert bad_pdf.json()["error"]["code"] == "invalid_pdf_format"

    short_jd = client.post(
        "/api/v1/screenings",
        files={"file": ("ok.pdf", make_sample_pdf(), "application/pdf")},
        data={"job_description": "Too short"},
    )
    assert short_jd.status_code == 400
    assert short_jd.json()["error"]["code"] == "invalid_job_description"


def test_not_found_returns_404(client: TestClient) -> None:
    missing_id = uuid.uuid4()
    assert client.get(f"/api/v1/screenings/{missing_id}").status_code == 404
    assert client.get(f"/api/v1/screenings/{missing_id}/resume").status_code == 404
    assert client.delete(f"/api/v1/screenings/{missing_id}").status_code == 404
    assert client.get(f"/api/v1/jobs/{missing_id}/ranking").status_code == 404


def test_job_ranking_orders_by_score_then_fewest_unverified_quotes(
    client: TestClient,
    fake_gemini: FakeGeminiService,
) -> None:
    # Candidate A: 95% Gemini score, 1 unverified quote
    fake_gemini.output = LLMScreeningOutput(
        match_score=95,
        inferred_job_title="Senior Backend Engineer",
        summary_reasoning="High match with one unverified quote.",
        strengths=["FastAPI"],
        gaps=[],
        requirements=[
            LLMRequirementJudgement(
                requirement_text="Python and FastAPI",
                importance="must_have",
                status="met",
                evidence_quote="Invented quote not present in resume text",
                reasoning="Hallucinated excerpt.",
            )
        ],
    )
    resp_a = client.post(
        "/api/v1/screenings",
        files={"file": ("candidate_unverified.pdf", make_sample_pdf(), "application/pdf")},
        data={"job_description": SAMPLE_JD},
    )
    assert resp_a.status_code == 201
    job_id = resp_a.json()["job"]["id"]

    # Candidate B: 95% Gemini score, 0 unverified quotes (should rank ABOVE Candidate A!)
    fake_gemini.output = LLMScreeningOutput(
        match_score=95,
        inferred_job_title="Senior Backend Engineer",
        summary_reasoning="High match with verified quote.",
        strengths=["FastAPI"],
        gaps=[],
        requirements=[
            LLMRequirementJudgement(
                requirement_text="Python and FastAPI",
                importance="must_have",
                status="met",
                evidence_quote="Built REST APIs using Python and FastAPI for 4 years.",
                reasoning="Verified excerpt.",
            )
        ],
    )
    resp_b = client.post(
        "/api/v1/screenings",
        files={"file": ("candidate_verified.pdf", make_sample_pdf(), "application/pdf")},
        data={"job_description": SAMPLE_JD},
    )
    assert resp_b.status_code == 201
    assert resp_b.json()["job"]["id"] == job_id

    # Candidate C: 55% Gemini score
    fake_gemini.output = LLMScreeningOutput(
        match_score=55,
        inferred_job_title="Senior Backend Engineer",
        summary_reasoning="Partial match.",
        strengths=["Python"],
        gaps=["Depth"],
        requirements=[
            LLMRequirementJudgement(
                requirement_text="Python and FastAPI",
                importance="must_have",
                status="partial",
                evidence_quote="Built REST APIs using Python and FastAPI for 4 years.",
                reasoning="Partial depth.",
            )
        ],
    )
    resp_c = client.post(
        "/api/v1/screenings",
        files={"file": ("candidate_partial.pdf", make_sample_pdf(), "application/pdf")},
        data={"job_description": SAMPLE_JD},
    )
    assert resp_c.status_code == 201

    ranking_resp = client.get(f"/api/v1/jobs/{job_id}/ranking")
    assert ranking_resp.status_code == 200
    ranking = ranking_resp.json()
    assert ranking["total_candidates"] == 3
    names = [c["resume_filename"] for c in ranking["candidates"]]
    assert names == [
        "candidate_verified.pdf",
        "candidate_unverified.pdf",
        "candidate_partial.pdf",
    ]
    assert [c["rank"] for c in ranking["candidates"]] == [1, 2, 3]

    # Job role filter endpoint returns the job with accurate candidate count & top score.
    jobs_resp = client.get("/api/v1/jobs")
    assert jobs_resp.status_code == 200
    jobs_list = jobs_resp.json()
    assert len(jobs_list) == 1
    assert jobs_list[0]["id"] == job_id
    assert jobs_list[0]["candidate_count"] == 3
    assert jobs_list[0]["top_score"] == 95.0

    # Global rankings endpoint returns all candidates ordered highest score first + role filter.
    global_resp = client.get("/api/v1/rankings")
    assert global_resp.status_code == 200
    global_body = global_resp.json()
    assert global_body["total_candidates"] == 3
    assert [c["resume_filename"] for c in global_body["candidates"]] == [
        "candidate_verified.pdf",
        "candidate_unverified.pdf",
        "candidate_partial.pdf",
    ]
    assert global_body["available_roles"][0]["role_key"] == "senior backend engineer"

    filtered_resp = client.get("/api/v1/rankings?role=Senior%20Backend%20Engineer")
    assert filtered_resp.status_code == 200
    assert filtered_resp.json()["total_candidates"] == 3

    empty_role_resp = client.get("/api/v1/rankings?role=Python%20Developer")
    assert empty_role_resp.status_code == 200
    assert empty_role_resp.json()["total_candidates"] == 0
