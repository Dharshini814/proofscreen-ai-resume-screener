"""PDF upload validation and text-only extraction service."""

from __future__ import annotations

import io
import logging
import re
from dataclasses import dataclass
from pathlib import PurePath

from fastapi import status
from pypdf import PdfReader
from pypdf.errors import FileNotDecryptedError, PdfReadError

from app.core.errors import AppError

logger = logging.getLogger(__name__)

PDF_MAGIC_BYTES = b"%PDF-"
MIN_EXTRACTED_CHARS = 30
MIN_EXTRACTED_WORDS = 5
MAX_FILENAME_LENGTH = 255

_LIGATURE_MAP = str.maketrans(
    {
        "\ufb00": "ff",
        "\ufb01": "fi",
        "\ufb02": "fl",
        "\ufb03": "ffi",
        "\ufb04": "ffl",
        "\u00a0": " ",
    }
)
_CONTROL_CHARS_RE = re.compile(r"[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]")
_MULTI_SPACE_RE = re.compile(r"[ \t]+")
_MULTI_NEWLINE_RE = re.compile(r"\n{3,}")
_WORD_RE = re.compile(r"[A-Za-z0-9]+")


class PDFValidationError(AppError):
    """Raised when an uploaded file fails PDF safety or readability checks."""


@dataclass(frozen=True, slots=True)
class ExtractedPDF:
    """Validated PDF payload ready for PII redaction, LLM analysis, and storage."""

    filename: str
    content_type: str
    file_size_bytes: int
    pdf_bytes: bytes
    extracted_text: str
    page_count: int


def sanitize_filename(raw_filename: str | None) -> str:
    """Strip paths and control characters so filenames are safe to store and display."""
    if not raw_filename:
        return "resume.pdf"
    base_name = PurePath(raw_filename.replace("\\", "/")).name
    cleaned = _CONTROL_CHARS_RE.sub("", base_name).strip().strip('"\'')
    if not cleaned:
        return "resume.pdf"
    if not cleaned.lower().endswith(".pdf"):
        cleaned = f"{cleaned}.pdf"
    return cleaned[:MAX_FILENAME_LENGTH]


def normalize_extracted_text(raw_text: str) -> str:
    """Normalize line breaks, ligatures, and spacing without altering wording."""
    text = raw_text.translate(_LIGATURE_MAP)
    text = text.replace("\r\n", "\n").replace("\r", "\n")
    text = _CONTROL_CHARS_RE.sub("", text)
    lines = [_MULTI_SPACE_RE.sub(" ", line).strip() for line in text.split("\n")]
    normalized = "\n".join(lines)
    return _MULTI_NEWLINE_RE.sub("\n\n", normalized).strip()


def validate_and_extract_pdf(
    file_bytes: bytes,
    *,
    filename: str | None,
    content_type: str | None,
    max_size_bytes: int,
) -> ExtractedPDF:
    """Validate an uploaded PDF and extract plain text only (no images or scripts).

    Checks performed in order:
    1. Non-empty payload
    2. Size limit (default 5 MB)
    3. Real PDF magic bytes (`%PDF-`) rather than trusting extension or MIME type
    4. Readable structure (rejects corrupt files)
    5. Encryption / password protection
    6. At least one page and sufficient extractable text (rejects scanned images)
    """
    safe_name = sanitize_filename(filename)
    size = len(file_bytes)

    if size == 0:
        raise PDFValidationError(
            "The uploaded file is empty. Please upload a valid PDF resume.",
            status_code=status.HTTP_400_BAD_REQUEST,
            code="empty_file",
        )

    if size > max_size_bytes:
        max_mb = max_size_bytes / (1024 * 1024)
        raise PDFValidationError(
            f"File exceeds the {max_mb:g} MB limit. Please upload a smaller PDF.",
            status_code=413,
            code="file_too_large",
        )

    if not file_bytes.startswith(PDF_MAGIC_BYTES):
        raise PDFValidationError(
            "Invalid file format. Please upload a genuine PDF file.",
            status_code=status.HTTP_400_BAD_REQUEST,
            code="invalid_pdf_format",
        )

    try:
        reader = PdfReader(io.BytesIO(file_bytes), strict=False)
    except (PdfReadError, OSError, ValueError, KeyError, TypeError) as exc:
        logger.info("Rejected corrupt PDF upload (size=%d bytes).", size)
        raise PDFValidationError(
            "This PDF appears to be corrupted or unreadable. Please re-export it and try again.",
            status_code=status.HTTP_400_BAD_REQUEST,
            code="corrupt_pdf",
        ) from exc

    if reader.is_encrypted:
        # Some PDFs carry owner-only permission flags with an empty user password.
        try:
            decrypted = reader.decrypt("")
        except Exception:
            decrypted = 0
        if not decrypted:
            raise PDFValidationError(
                "This PDF is password-protected or encrypted. "
                "Please upload an unlocked PDF copy.",
                status_code=status.HTTP_400_BAD_REQUEST,
                code="encrypted_pdf",
            )

    try:
        page_count = len(reader.pages)
    except (PdfReadError, FileNotDecryptedError, OSError, ValueError, KeyError) as exc:
        raise PDFValidationError(
            "This PDF could not be read. Please verify the file is not damaged or encrypted.",
            status_code=status.HTTP_400_BAD_REQUEST,
            code="corrupt_pdf",
        ) from exc

    if page_count == 0:
        raise PDFValidationError(
            "This PDF contains no pages. Please upload a valid resume PDF.",
            status_code=status.HTTP_400_BAD_REQUEST,
            code="empty_pdf",
        )

    extracted_pages: list[str] = []
    try:
        for page in reader.pages:
            # Text-only extraction intentionally drops embedded images (e.g., headshots).
            page_text = page.extract_text() or ""
            if page_text.strip():
                extracted_pages.append(page_text)
    except FileNotDecryptedError as exc:
        raise PDFValidationError(
            "This PDF is password-protected or encrypted. Please upload an unlocked PDF copy.",
            status_code=status.HTTP_400_BAD_REQUEST,
            code="encrypted_pdf",
        ) from exc
    except (PdfReadError, OSError, ValueError, KeyError, TypeError) as exc:
        logger.info("Failed extracting text from PDF (pages=%d, size=%d).", page_count, size)
        raise PDFValidationError(
            "Failed to read text from this PDF. It may be damaged or use an unsupported encoding.",
            status_code=status.HTTP_400_BAD_REQUEST,
            code="corrupt_pdf",
        ) from exc

    normalized_text = normalize_extracted_text("\n\n".join(extracted_pages))
    word_count = len(_WORD_RE.findall(normalized_text))

    if len(normalized_text) < MIN_EXTRACTED_CHARS or word_count < MIN_EXTRACTED_WORDS:
        raise PDFValidationError(
            "No readable text was found in this PDF. It looks like a scanned image or blank file. "
            "Please upload a text-based PDF (OCR is not enabled in this demo).",
            status_code=422,
            code="scanned_pdf",
        )

    logger.info(
        "Validated PDF upload (pages=%d, size=%d bytes, chars=%d).",
        page_count,
        size,
        len(normalized_text),
    )

    return ExtractedPDF(
        filename=safe_name,
        content_type="application/pdf" if content_type != "application/pdf" else content_type,
        file_size_bytes=size,
        pdf_bytes=file_bytes,
        extracted_text=normalized_text,
        page_count=page_count,
    )
