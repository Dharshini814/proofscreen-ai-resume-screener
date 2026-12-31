"""Unit tests for best-effort PII and demographic redaction."""

from __future__ import annotations

from app.services.pii_service import redact_pii


def test_redacts_common_pii_and_demographics_while_preserving_skills() -> None:
    raw_resume = """Jane Doe
jane.doe@example.com | +1 (415) 555-0199 | linkedin.com/in/janedoe
Address: 123 Market Street, San Francisco, CA 94105
Date of Birth: 1995-04-12
Gender: Female (she/her)
[Photo]

SUMMARY
Senior Backend Engineer with 5 years building Python, FastAPI, and PostgreSQL APIs (2020 - 2025).

EXPERIENCE
Built event-driven services handling 10,000 requests/minute using Docker and AWS.
"""
    result = redact_pii(raw_resume)

    # PII & demographics should be removed
    for sensitive in [
        "Jane Doe",
        "jane.doe@example.com",
        "415",
        "555-0199",
        "linkedin.com/in/janedoe",
        "123 Market Street",
        "1995-04-12",
        "Female",
        "she/her",
        "[Photo]",
    ]:
        assert sensitive not in result.redacted_text

    # Job-relevant content & date ranges must stay intact
    for keep in [
        "Senior Backend Engineer",
        "Python",
        "FastAPI",
        "PostgreSQL",
        "2020 - 2025",
        "AWS",
    ]:
        assert keep in result.redacted_text

    # Summary tracks counts only (no raw values)
    assert result.summary["emails"] == 1
    assert result.summary["phones"] == 1
    assert result.summary["links"] == 1
    assert result.summary["addresses"] >= 1
    assert result.summary["demographics"] >= 2
    assert result.summary["photo_details"] == 1
    assert result.summary["names"] == 1


def test_does_not_redact_section_headings_as_names() -> None:
    text = """PROFESSIONAL SUMMARY
Experienced engineer focused on React, TypeScript, and accessibility.
"""
    result = redact_pii(text)
    assert "PROFESSIONAL SUMMARY" in result.redacted_text
    assert "names" not in result.summary


def test_does_not_treat_year_range_as_phone_number() -> None:
    text = "Software Engineer, Acme Corp (2019 - 2024)\nDesigned REST APIs in Python."
    result = redact_pii(text)
    assert "2019 - 2024" in result.redacted_text
    assert "phones" not in result.summary


def test_redacts_labeled_name_and_inline_age() -> None:
    text = "Full Name: Alex Rivera\nAge: 29 years old\nSkills: SQL, Python, FastAPI"
    result = redact_pii(text)
    assert "Alex Rivera" not in result.redacted_text
    assert "29 years old" not in result.redacted_text
    assert "FastAPI" in result.redacted_text
