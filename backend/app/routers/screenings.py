"""REST endpoints for creating, listing, retrieving, and deleting screenings."""

from __future__ import annotations

import uuid

from fastapi import APIRouter, Depends, File, Form, Query, Request, Response, UploadFile, status
from fastapi.concurrency import run_in_threadpool
from sqlalchemy.orm import Session

from app.core.config import Settings, get_settings
from app.core.limiter import get_screening_rate_limit, limiter
from app.db.session import get_db
from app.repositories.job_repository import JobRepository
from app.repositories.screening_repository import ScreeningRepository
from app.schemas.screening import PaginatedScreeningsResponse, ScreeningDetailResponse
from app.services.gemini_service import GeminiService
from app.services.screening_service import ScreeningService

router = APIRouter(prefix="/screenings", tags=["screenings"])


def get_screening_service(
    db: Session = Depends(get_db),
    settings: Settings = Depends(get_settings),
) -> ScreeningService:
    """Build a per-request ScreeningService with injected repositories and config."""
    return ScreeningService(
        job_repo=JobRepository(db),
        screening_repo=ScreeningRepository(db),
        gemini_service=GeminiService(settings),
        settings=settings,
    )


@router.post(
    "",
    response_model=ScreeningDetailResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Screen a PDF resume against a job description",
)
@limiter.limit(get_screening_rate_limit)
async def create_screening(
    request: Request,  # Required by slowapi rate limiter
    file: UploadFile = File(..., description="Text-based PDF resume (max 5 MB)."),
    job_description: str = Form(..., description="Target job description text."),
    job_title: str | None = Form(default=None, description="Optional role title override."),
    service: ScreeningService = Depends(get_screening_service),
    settings: Settings = Depends(get_settings),
) -> ScreeningDetailResponse:
    """Validate PDF, redact PII, evaluate with Gemini, calculate score, and store result."""
    # Read at most limit + 1 bytes so oversized uploads never exhaust server memory.
    file_bytes = await file.read(settings.max_upload_size_bytes + 1)
    # Run blocking PDF/Gemini/DB work in a threadpool so the event loop stays responsive.
    return await run_in_threadpool(
        service.create_screening,
        file_bytes=file_bytes,
        filename=file.filename,
        content_type=file.content_type,
        job_description=job_description,
        job_title=job_title,
    )


@router.get(
    "",
    response_model=PaginatedScreeningsResponse,
    summary="List past screenings (paginated)",
)
def list_screenings(
    page: int = Query(default=1, ge=1, description="1-based page number."),
    page_size: int = Query(default=10, ge=1, le=50, description="Items per page."),
    service: ScreeningService = Depends(get_screening_service),
) -> PaginatedScreeningsResponse:
    """Return lightweight screening summaries sorted newest first."""
    return service.list_screenings(page=page, page_size=page_size)


@router.get(
    "/{screening_id}",
    response_model=ScreeningDetailResponse,
    summary="Get full screening result and requirement evidence",
)
def get_screening(
    screening_id: uuid.UUID,
    service: ScreeningService = Depends(get_screening_service),
) -> ScreeningDetailResponse:
    """Fetch complete score breakdown, quotes, verification flags, and reasoning."""
    return service.get_screening(screening_id)


@router.get(
    "/{screening_id}/resume",
    summary="View or download the original uploaded PDF resume",
)
def get_screening_resume(
    screening_id: uuid.UUID,
    service: ScreeningService = Depends(get_screening_service),
) -> Response:
    """Serve the stored PDF inline with safe headers so recruiters can inspect it."""
    pdf_bytes, filename = service.get_resume_pdf(screening_id)
    safe_header_name = filename.replace('"', "").replace("\r", "").replace("\n", "")
    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={
            "Content-Disposition": f'inline; filename="{safe_header_name}"',
            "X-Content-Type-Options": "nosniff",
            "Cache-Control": "private, max-age=300",
        },
    )


@router.delete(
    "/{screening_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Delete a screening result",
)
def delete_screening(
    screening_id: uuid.UUID,
    service: ScreeningService = Depends(get_screening_service),
) -> Response:
    """Delete a screening and clean up orphaned resume/job rows."""
    service.delete_screening(screening_id)
    return Response(status_code=status.HTTP_204_NO_CONTENT)
