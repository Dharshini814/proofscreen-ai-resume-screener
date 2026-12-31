"""Unit tests for PDF validation and text-only extraction."""

from __future__ import annotations

import io

import pytest
from pypdf import PdfWriter
from reportlab.pdfgen import canvas

from app.services.pdf_service import PDFValidationError, sanitize_filename, validate_and_extract_pdf

MAX_5MB = 5 * 1024 * 1024


def _build_text_pdf(lines: list[str]) -> bytes:
    """Create a real in-memory text PDF using reportlab."""
    buffer = io.BytesIO()
    pdf = canvas.Canvas(buffer)
    y = 780
    for line in lines:
        pdf.drawString(50, y, line)
        y -= 18
    pdf.save()
    return buffer.getvalue()


def _build_blank_pdf() -> bytes:
    """Create a valid PDF with one blank page (simulates a scanned/image-only PDF)."""
    writer = PdfWriter()
    writer.add_blank_page(width=612, height=792)
    buffer = io.BytesIO()
    writer.write(buffer)
    return buffer.getvalue()


def _build_encrypted_pdf(password: str = "secret123") -> bytes:
    """Create a password-protected PDF."""
    raw = _build_text_pdf(
        [
            "Senior Python Engineer with 5 years of FastAPI and PostgreSQL experience.",
            "Built scalable microservices and automated CI/CD pipelines.",
        ]
    )
    writer = PdfWriter(clone_from=io.BytesIO(raw))
    writer.encrypt(password)
    buffer = io.BytesIO()
    writer.write(buffer)
    return buffer.getvalue()


def test_valid_text_pdf_extracts_cleanly() -> None:
    pdf_bytes = _build_text_pdf(
        [
            "Senior Backend Engineer",
            "5+ years building FastAPI APIs, PostgreSQL databases, and Docker services.",
        ]
    )
    result = validate_and_extract_pdf(
        pdf_bytes,
        filename="sample_resume.pdf",
        content_type="application/pdf",
        max_size_bytes=MAX_5MB,
    )
    assert result.page_count == 1
    assert result.filename == "sample_resume.pdf"
    assert "FastAPI" in result.extracted_text
    assert result.file_size_bytes == len(pdf_bytes)


def test_empty_file_rejected() -> None:
    with pytest.raises(PDFValidationError) as exc_info:
        validate_and_extract_pdf(
            b"",
            filename="empty.pdf",
            content_type="application/pdf",
            max_size_bytes=MAX_5MB,
        )
    assert exc_info.value.code == "empty_file"
    assert exc_info.value.status_code == 400


def test_oversized_file_rejected() -> None:
    fake_big = b"%PDF-" + b"0" * (MAX_5MB + 1)
    with pytest.raises(PDFValidationError) as exc_info:
        validate_and_extract_pdf(
            fake_big,
            filename="big.pdf",
            content_type="application/pdf",
            max_size_bytes=MAX_5MB,
        )
    assert exc_info.value.code == "file_too_large"
    assert exc_info.value.status_code == 413


def test_non_pdf_magic_bytes_rejected() -> None:
    with pytest.raises(PDFValidationError) as exc_info:
        validate_and_extract_pdf(
            b"This is just plain text disguised as a PDF.",
            filename="fake.pdf",
            content_type="application/pdf",
            max_size_bytes=MAX_5MB,
        )
    assert exc_info.value.code == "invalid_pdf_format"


def test_corrupt_pdf_rejected() -> None:
    with pytest.raises(PDFValidationError) as exc_info:
        validate_and_extract_pdf(
            b"%PDF-1.7\n%%not a valid pdf body at all",
            filename="broken.pdf",
            content_type="application/pdf",
            max_size_bytes=MAX_5MB,
        )
    assert exc_info.value.code == "corrupt_pdf"


def test_encrypted_pdf_rejected() -> None:
    encrypted = _build_encrypted_pdf()
    with pytest.raises(PDFValidationError) as exc_info:
        validate_and_extract_pdf(
            encrypted,
            filename="locked.pdf",
            content_type="application/pdf",
            max_size_bytes=MAX_5MB,
        )
    assert exc_info.value.code == "encrypted_pdf"


def test_scanned_or_blank_pdf_rejected() -> None:
    blank = _build_blank_pdf()
    with pytest.raises(PDFValidationError) as exc_info:
        validate_and_extract_pdf(
            blank,
            filename="scanned.pdf",
            content_type="application/pdf",
            max_size_bytes=MAX_5MB,
        )
    assert exc_info.value.code == "scanned_pdf"
    assert exc_info.value.status_code == 422


def test_sanitize_filename_strips_paths_and_control_chars() -> None:
    assert sanitize_filename("../../evil/resume\x00.pdf") == "resume.pdf"
    assert sanitize_filename("candidate") == "candidate.pdf"
    assert sanitize_filename(None) == "resume.pdf"
