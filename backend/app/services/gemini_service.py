"""Google Gemini API client wrapper with structured JSON output, timeouts, and retries."""

from __future__ import annotations

import logging
import random
import time

import httpx
from google import genai
from google.genai import errors as genai_errors
from google.genai import types
from pydantic import ValidationError

from app.core.config import Settings
from app.core.errors import AppError
from app.prompts.screening_prompt import SYSTEM_INSTRUCTION, build_screening_user_prompt
from app.schemas.llm import GeminiScreeningSchema, LLMScreeningOutput

logger = logging.getLogger(__name__)

_RETRYABLE_STATUS_CODES = frozenset({429, 500, 502, 503, 504})
_PLACEHOLDER_KEY = "your_gemini_api_key_here"


class LLMServiceError(AppError):
    """Raised when Gemini fails, times out, is misconfigured, or returns invalid JSON."""


class GeminiService:
    """Calls Gemini using GEMINI_MODEL with strict Pydantic JSON schema validation."""

    def __init__(self, settings: Settings) -> None:
        self._settings = settings
        self._client: genai.Client | None = None

    def _get_client(self) -> genai.Client:
        """Lazily initialize the Gemini client so tests/health work without an API key."""
        api_key = self._settings.gemini_api_key.strip()
        if not api_key or api_key == _PLACEHOLDER_KEY:
            raise LLMServiceError(
                "Gemini API key is not configured. Set GEMINI_API_KEY in your environment.",
                status_code=503,
                code="llm_not_configured",
            )
        if self._client is None:
            timeout_ms = int(self._settings.gemini_timeout_seconds * 1000)
            self._client = genai.Client(
                api_key=api_key,
                http_options=types.HttpOptions(
                    timeout=timeout_ms,
                    # Disable hidden SDK retries so our explicit backoff loop stays in control.
                    retry_options=types.HttpRetryOptions(attempts=1),
                ),
            )
        return self._client

    def evaluate_resume(
        self,
        *,
        job_description: str,
        redacted_resume_text: str,
    ) -> LLMScreeningOutput:
        """Send redacted resume + JD to Gemini and return validated structured judgements."""
        client = self._get_client()
        model_name = self._settings.gemini_model
        max_attempts = self._settings.gemini_max_retries + 1

        user_prompt = build_screening_user_prompt(
            job_description=job_description,
            redacted_resume_text=redacted_resume_text,
        )
        config = types.GenerateContentConfig(
            system_instruction=SYSTEM_INSTRUCTION,
            temperature=0.1,
            response_mime_type="application/json",
            response_schema=GeminiScreeningSchema,
        )

        last_error_code = "llm_unavailable"
        last_message = "The AI evaluation service is temporarily unavailable. Please try again."

        for attempt in range(1, max_attempts + 1):
            started = time.perf_counter()
            try:
                response = client.models.generate_content(
                    model=model_name,
                    contents=user_prompt,
                    config=config,
                )
                raw_text = response.text or ""
                if not raw_text.strip():
                    raise ValueError("Gemini returned an empty response body.")

                parsed = LLMScreeningOutput.model_validate_json(raw_text)
                elapsed_ms = int((time.perf_counter() - started) * 1000)
                logger.info(
                    "Gemini evaluation succeeded (model=%s, attempt=%d, ms=%d, requirements=%d).",
                    model_name,
                    attempt,
                    elapsed_ms,
                    len(parsed.requirements),
                )
                return parsed

            except genai_errors.APIError as exc:
                status_code = getattr(exc, "code", None)
                error_detail = str(getattr(exc, "message", "") or "")[:200]
                logger.warning(
                    "Gemini API error (model=%s, attempt=%d/%d, status=%s, detail=%s).",
                    model_name,
                    attempt,
                    max_attempts,
                    status_code,
                    error_detail,
                )
                if status_code not in _RETRYABLE_STATUS_CODES:
                    if status_code in {401, 403}:
                        raise LLMServiceError(
                            "Gemini API rejected authentication. Verify GEMINI_API_KEY.",
                            status_code=502,
                            code="llm_auth_error",
                        ) from exc
                    if status_code == 404:
                        raise LLMServiceError(
                            f"Configured GEMINI_MODEL '{model_name}' was not found or is "
                            "unavailable for your API key.",
                            status_code=502,
                            code="llm_model_not_found",
                        ) from exc
                    raise LLMServiceError(
                        "The AI service rejected the request. Please check your configuration.",
                        status_code=502,
                        code="llm_request_error",
                    ) from exc

                last_error_code = "llm_rate_limited" if status_code == 429 else "llm_unavailable"
                last_message = (
                    "The AI service is rate-limited right now. Please wait a moment and try again."
                    if status_code == 429
                    else "The AI service is temporarily unavailable. Please try again."
                )

            except (ValidationError, ValueError) as exc:
                logger.warning(
                    "Gemini returned invalid structured JSON (model=%s, attempt=%d/%d).",
                    model_name,
                    attempt,
                    max_attempts,
                )
                last_error_code = "llm_invalid_response"
                last_message = (
                    "The AI service returned an unexpected format. Please try running again."
                )
                if attempt == max_attempts:
                    raise LLMServiceError(
                        last_message,
                        status_code=502,
                        code=last_error_code,
                    ) from exc

            except (
                TimeoutError,
                ConnectionError,
                OSError,
                httpx.TimeoutException,
                httpx.TransportError,
            ) as exc:
                logger.warning(
                    "Gemini connection/timeout error (model=%s, attempt=%d/%d, type=%s).",
                    model_name,
                    attempt,
                    max_attempts,
                    type(exc).__name__,
                )
                last_error_code = "llm_timeout"
                last_message = "The AI evaluation timed out. Please try again."

            if attempt < max_attempts:
                # Exponential backoff with small random jitter avoids thundering retries.
                delay = (0.5 * (2 ** (attempt - 1))) + random.uniform(0.0, 0.25)
                time.sleep(delay)

        status_out = 429 if last_error_code == "llm_rate_limited" else 504
        if last_error_code == "llm_unavailable":
            status_out = 502
        raise LLMServiceError(last_message, status_code=status_out, code=last_error_code)
