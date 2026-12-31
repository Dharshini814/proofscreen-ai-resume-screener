"""Unit tests for GeminiService retry, validation, and missing-key handling."""

from __future__ import annotations

from unittest.mock import MagicMock, patch

import pytest

from app.core.config import Settings
from app.services.gemini_service import GeminiService, LLMServiceError
from tests.conftest import default_llm_output


def test_missing_api_key_raises_clear_503() -> None:
    service = GeminiService(Settings(gemini_api_key="your_gemini_api_key_here"))
    with pytest.raises(LLMServiceError) as exc_info:
        service.evaluate_resume(
            job_description="Valid JD text here.",
            redacted_resume_text="Resume",
        )
    assert exc_info.value.status_code == 503
    assert exc_info.value.code == "llm_not_configured"


def test_retries_invalid_json_then_succeeds() -> None:
    service = GeminiService(
        Settings(gemini_api_key="real-key", gemini_model="gemini-3.8-flash", gemini_max_retries=2)
    )
    bad_resp = MagicMock(text="{not valid json")
    good_resp = MagicMock(text=default_llm_output().model_dump_json())

    mock_client = MagicMock()
    mock_client.models.generate_content.side_effect = [bad_resp, good_resp]
    service._client = mock_client

    with patch("app.services.gemini_service.time.sleep"):
        result = service.evaluate_resume(
            job_description="Backend Engineer with Python and FastAPI.",
            redacted_resume_text="Built REST APIs using Python and FastAPI.",
        )

    assert mock_client.models.generate_content.call_count == 2
    assert result.inferred_job_title == "Senior Backend Engineer"


def test_fails_after_exhausting_retries_on_timeout() -> None:
    service = GeminiService(
        Settings(gemini_api_key="real-key", gemini_model="gemini-3.8-flash", gemini_max_retries=1)
    )
    mock_client = MagicMock()
    mock_client.models.generate_content.side_effect = TimeoutError("timed out")
    service._client = mock_client

    with patch("app.services.gemini_service.time.sleep"), pytest.raises(LLMServiceError) as exc:
        service.evaluate_resume(
            job_description="Backend Engineer with Python.",
            redacted_resume_text="Python developer.",
        )

    assert mock_client.models.generate_content.call_count == 2
    assert exc.value.code == "llm_timeout"
    assert exc.value.status_code == 504
