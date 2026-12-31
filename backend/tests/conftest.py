"""Shared pytest fixtures for fast, isolated API tests with Gemini mocked."""

from __future__ import annotations

import io
from collections.abc import Generator

import pytest
from fastapi.testclient import TestClient
from reportlab.pdfgen import canvas
from sqlalchemy import create_engine, event
from sqlalchemy.engine import Engine
from sqlalchemy.orm import Session, sessionmaker
from sqlalchemy.pool import StaticPool

import app.models  # noqa: F401
from app.core.config import Settings, get_settings
from app.core.limiter import limiter
from app.db.base import Base
from app.db.session import get_db
from app.main import create_app
from app.repositories.job_repository import JobRepository
from app.repositories.screening_repository import ScreeningRepository
from app.routers.screenings import get_screening_service
from app.schemas.llm import LLMInterviewQuestion, LLMRequirementJudgement, LLMScreeningOutput
from app.services.screening_service import ScreeningService


class FakeGeminiService:
    """Deterministic in-memory stand-in for GeminiService used in API tests."""

    def __init__(self, output: LLMScreeningOutput | None = None) -> None:
        self.output = output or default_llm_output()
        self.calls: list[dict[str, str]] = []

    def evaluate_resume(
        self,
        *,
        job_description: str,
        redacted_resume_text: str,
    ) -> LLMScreeningOutput:
        self.calls.append(
            {
                "job_description": job_description,
                "redacted_resume_text": redacted_resume_text,
            }
        )
        return self.output


def default_llm_output() -> LLMScreeningOutput:
    """Build a realistic structured evaluation matching make_sample_pdf()."""
    return LLMScreeningOutput(
        match_score=84,
        inferred_job_title="Senior Backend Engineer",
        summary_reasoning="Strong Python and FastAPI foundation with a Kubernetes gap.",
        strengths=["Built FastAPI microservices", "Production PostgreSQL experience"],
        gaps=["No Kubernetes experience listed"],
        requirements=[
            LLMRequirementJudgement(
                requirement_text="Python and FastAPI experience",
                importance="must_have",
                status="met",
                evidence_quote="Built REST APIs using Python and FastAPI for 4 years.",
                reasoning="Direct evidence of FastAPI API development.",
            ),
            LLMRequirementJudgement(
                requirement_text="PostgreSQL database management",
                importance="must_have",
                status="met",
                evidence_quote="Managed PostgreSQL databases in production.",
                reasoning="Clear production database experience.",
            ),
            LLMRequirementJudgement(
                requirement_text="Kubernetes orchestration",
                importance="nice_to_have",
                status="missing",
                evidence_quote=None,
                reasoning="Not mentioned anywhere in the resume.",
            ),
        ],
        interview_questions=[
            LLMInterviewQuestion(
                target_gap="Kubernetes orchestration",
                question="How would you migrate a Dockerized FastAPI service to Kubernetes?",
                what_to_listen_for="Mentions deployments, health probes, secrets, and rollouts.",
                difficulty="intermediate",
            )
        ],
    )


def make_sample_pdf(lines: list[str] | None = None) -> bytes:
    """Generate a valid in-memory text PDF for upload tests."""
    content = lines or [
        "Alex Sample",
        "alex.sample@example.com | +1 415 555 0100",
        "Built REST APIs using Python and FastAPI for 4 years.",
        "Managed PostgreSQL databases in production.",
    ]
    buffer = io.BytesIO()
    pdf = canvas.Canvas(buffer)
    y = 780
    for line in content:
        pdf.drawString(50, y, line)
        y -= 18
    pdf.save()
    return buffer.getvalue()


@pytest.fixture()
def test_settings() -> Settings:
    """Settings configured with generous rate limit for test isolation."""
    return Settings(
        database_url="sqlite+pysqlite:///:memory:",
        gemini_api_key="test-key",
        gemini_model="gemini-3.8-flash",
        rate_limit_screenings="1000/minute",
    )


@pytest.fixture()
def db_session() -> Generator[Session, None, None]:
    """Create a fresh in-memory SQLite schema with foreign keys enabled per test."""
    engine = create_engine(
        "sqlite+pysqlite:///:memory:",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )

    @event.listens_for(Engine, "connect")
    def _enable_sqlite_fk(dbapi_connection, _connection_record) -> None:  # type: ignore[no-untyped-def]  # noqa: E501
        cursor = dbapi_connection.cursor()
        cursor.execute("PRAGMA foreign_keys=ON")
        cursor.close()

    Base.metadata.create_all(bind=engine)
    session_local = sessionmaker(bind=engine, autoflush=False, autocommit=False)
    session = session_local()
    try:
        yield session
    finally:
        session.close()
        Base.metadata.drop_all(bind=engine)
        engine.dispose()


@pytest.fixture()
def fake_gemini() -> FakeGeminiService:
    """Provide a controllable fake Gemini service."""
    return FakeGeminiService()


@pytest.fixture()
def client(
    db_session: Session,
    test_settings: Settings,
    fake_gemini: FakeGeminiService,
) -> Generator[TestClient, None, None]:
    """Build a FastAPI TestClient wired to the test DB and mocked Gemini service."""
    app = create_app()
    limiter.enabled = False

    def _override_db() -> Generator[Session, None, None]:
        yield db_session

    def _override_settings() -> Settings:
        return test_settings

    def _override_service() -> ScreeningService:
        return ScreeningService(
            job_repo=JobRepository(db_session),
            screening_repo=ScreeningRepository(db_session),
            gemini_service=fake_gemini,  # type: ignore[arg-type]
            settings=test_settings,
        )

    app.dependency_overrides[get_db] = _override_db
    app.dependency_overrides[get_settings] = _override_settings
    app.dependency_overrides[get_screening_service] = _override_service

    try:
        with TestClient(app) as test_client:
            yield test_client
    finally:
        app.dependency_overrides.clear()
        limiter.enabled = True
