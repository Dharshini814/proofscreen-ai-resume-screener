"""Best-effort PII and demographic redaction applied before any LLM call.

Note: Automated regex/heuristic redaction cannot guarantee 100% removal on every
resume layout. The UI explicitly communicates that this step is best-effort.
"""

from __future__ import annotations

import re
from dataclasses import dataclass

# Common resume section headings that must NOT be mistaken for a candidate name.
_SECTION_KEYWORDS = frozenset(
    {
        "summary",
        "profile",
        "objective",
        "about",
        "about me",
        "professional summary",
        "career summary",
        "executive summary",
        "experience",
        "work experience",
        "professional experience",
        "employment",
        "skills",
        "technical skills",
        "core skills",
        "key skills",
        "education",
        "projects",
        "key projects",
        "selected projects",
        "certifications",
        "certificates",
        "awards",
        "publications",
        "languages",
        "interests",
        "contact",
        "contact info",
        "contact information",
        "curriculum vitae",
        "resume",
    }
)

# Common role/stack words that appear on subtitle lines right below a candidate's name.
_ROLE_OR_TECH_WORDS = frozenset(
    {
        "engineer",
        "engineering",
        "developer",
        "architect",
        "manager",
        "designer",
        "analyst",
        "scientist",
        "specialist",
        "consultant",
        "intern",
        "lead",
        "senior",
        "junior",
        "staff",
        "principal",
        "full",
        "stack",
        "frontend",
        "backend",
        "software",
        "data",
        "product",
        "cloud",
        "devops",
        "python",
        "react",
        "java",
        "node",
        "typescript",
        "aws",
        "azure",
        "gcp",
        "remote",
    }
)

_EMAIL_RE = re.compile(r"\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b")

# Matches URLs / profile handles that frequently embed the candidate's full name.
_URL_RE = re.compile(
    r"(?:https?://[^\s<>()]+|www\.[^\s<>()]+|"
    r"\b(?:linkedin\.com/in|github\.com|gitlab\.com|medium\.com/@|twitter\.com|x\.com)/[^\s,;|)]+)",
    re.IGNORECASE,
)

# Matches phone numbers with optional country code, spaces, dots, dashes, or parentheses.
# Negative lookarounds prevent corrupting year ranges (e.g., 2020-2024) or short numbers.
_PHONE_RE = re.compile(
    r"(?<!\w)(?:\+?\d{1,3}[\s.\-]?)?(?:\(\d{2,5}\)|\d{2,5})[\s.\-]?\d{3,5}[\s.\-]?\d{3,5}(?!\w)"
)

_LABELED_NAME_RE = re.compile(
    r"(?im)^\s*(?:full\s+name|candidate\s+name|name)\s*[:\-]\s*.+$"
)

_LABELED_ADDRESS_RE = re.compile(
    r"(?im)^\s*(?:address|home\s+address|residential\s+address|street|mailing\s+address"
    r"|location|city|residence)\s*[:\-]\s*.+$"
)

_STREET_ADDRESS_RE = re.compile(
    r"(?i)\b\d{1,5}\s+[A-Za-z0-9.\- ]{2,40}\s+"
    r"(?:street|st|avenue|ave|road|rd|boulevard|blvd|lane|ln|drive|dr|court|ct|way|plaza|parkway|"
    r"pkwy)\.?(?:,\s*(?:apt|suite|ste|unit|#)\s*[A-Za-z0-9\-]+)?(?:,\s*[A-Za-z .\-]+){0,3}"
    r"(?:\s+\d{5,6}(?:-\d{4})?)?\b"
)

_CITY_STATE_ZIP_RE = re.compile(
    r"\b[A-Z][a-zA-Z .\-]{1,30},\s*(?:[A-Z]{2}|[A-Z][a-zA-Z ]{2,20})\s+\d{5,6}(?:-\d{4})?\b"
)

_LABELED_DEMOGRAPHIC_RE = re.compile(
    r"(?im)^\s*(?:date\s+of\s+birth|d\.?o\.?b\.?|birth\s*date|born|age|gender|sex|"
    r"pronouns|marital\s+status|nationality|religion|ethnicity|race|passport|"
    r"father'?s?\s+name|mother'?s?\s+name)\s*[:\-]\s*.+$"
)

_INLINE_AGE_RE = re.compile(
    r"(?i)\b(?:age\s*[:\-]?\s*\d{2}|\d{2}\s*(?:years?\s*old|y/o|yrs?\s*old))\b"
)
_INLINE_PRONOUNS_RE = re.compile(
    r"(?i)(?:\(\s*(?:he/him(?:/his)?|she/her(?:/hers)?|they/them(?:/theirs)?)\s*\)|"
    r"\b(?:he/him/his|she/her/hers|they/them/theirs|he/him|she/her|they/them)\b)"
)

_PHOTO_RE = re.compile(
    r"(?i)(?:\[\s*(?:photo|photograph|headshot|profile\s+photo|profile\s+picture|image|avatar)\s*\]|"
    r"^\s*(?:photo|photograph|headshot|profile\s+photo|profile\s+picture)\s*[:\-].*$|"
    r"\b(?:headshot|profile\s+photo|passport\s+photo|photo\s+attached)\b)",
    re.MULTILINE,
)

# Standalone header line containing 2–4 alphabetic name tokens (supports hyphens/apostrophes).
_NAME_TOKEN_RE = re.compile(r"^[A-Za-z][A-Za-z.'\-]*$")


@dataclass(frozen=True, slots=True)
class RedactionResult:
    """Redacted resume text plus aggregate counts (never raw removed values)."""

    redacted_text: str
    summary: dict[str, int]


def _redact_phone_if_valid(match: re.Match[str], counter: list[int]) -> str:
    """Replace match only when digit count matches a realistic phone number (8–15 digits)."""
    raw = match.group(0)
    digits = re.sub(r"\D", "", raw)
    if 8 <= len(digits) <= 15:
        counter[0] += 1
        return "[PHONE_REDACTED]"
    return raw


def _looks_like_name_header(line: str) -> bool:
    """Heuristic check for a standalone candidate name line near the top of a resume."""
    stripped = line.strip()
    if not stripped or len(stripped) > 60:
        return False
    # Ignore already-redacted placeholders or lines with punctuation common in prose.
    if "[" in stripped or ":" in stripped or "," in stripped or "|" in stripped or "@" in stripped:
        return False
    if any(ch.isdigit() for ch in stripped):
        return False
    if stripped.lower() in _SECTION_KEYWORDS:
        return False

    tokens = stripped.split()
    if not (2 <= len(tokens) <= 4):
        return False
    if not all(_NAME_TOKEN_RE.match(token) for token in tokens):
        return False
    if any(token.lower() in _ROLE_OR_TECH_WORDS for token in tokens):
        return False
    # Accept Title Case ("Jane Doe") or ALL CAPS ("JANE DOE").
    return all(token[0].isupper() for token in tokens)


def _redact_top_name_lines(text: str) -> tuple[str, int]:
    """Redact likely candidate-name lines in the first few non-empty lines of the resume."""
    lines = text.split("\n")
    redacted_count = 0
    non_empty_seen = 0

    for idx, line in enumerate(lines):
        if not line.strip():
            continue
        non_empty_seen += 1
        if non_empty_seen > 4:
            break
        if _looks_like_name_header(line):
            lines[idx] = "[NAME_REDACTED]"
            redacted_count += 1
            # Only redact the primary top name line so job titles/companies aren't touched.
            break

    return "\n".join(lines), redacted_count


def redact_pii(text: str) -> RedactionResult:
    """Remove detectable personal and demographic details before sending text to Gemini.

    Summary contains category counts only (e.g. `{"emails": 1, "phones": 1}`) so
    no removed personal information is ever logged or stored in metadata.
    """
    counts: dict[str, int] = {}

    def _record(category: str, amount: int) -> None:
        if amount > 0:
            counts[category] = counts.get(category, 0) + amount

    working = text

    # 1. Emails & profile URLs first so phone/name regexes don't split inside them.
    working, email_count = _EMAIL_RE.subn("[EMAIL_REDACTED]", working)
    _record("emails", email_count)

    working, link_count = _URL_RE.subn("[LINK_REDACTED]", working)
    _record("links", link_count)

    # 2. Phone numbers (validated by 8–15 digits to spare date ranges).
    phone_counter = [0]
    working = _PHONE_RE.sub(lambda m: _redact_phone_if_valid(m, phone_counter), working)
    _record("phones", phone_counter[0])

    # 3. Explicit photo / headshot references (image bytes were already dropped by pypdf).
    working, photo_count = _PHOTO_RE.subn("[PHOTO_REDACTED]", working)
    _record("photo_details", photo_count)

    # 4. Explicit demographic fields, ages, and pronouns.
    working, demo_label_count = _LABELED_DEMOGRAPHIC_RE.subn("[DEMOGRAPHIC_REDACTED]", working)
    working, age_count = _INLINE_AGE_RE.subn("[DEMOGRAPHIC_REDACTED]", working)
    working, pronoun_count = _INLINE_PRONOUNS_RE.subn("[DEMOGRAPHIC_REDACTED]", working)
    _record("demographics", demo_label_count + age_count + pronoun_count)

    # 5. Labeled and pattern-matched postal addresses / locations.
    working, addr_label_count = _LABELED_ADDRESS_RE.subn("[ADDRESS_REDACTED]", working)
    working, street_count = _STREET_ADDRESS_RE.subn("[ADDRESS_REDACTED]", working)
    working, zip_count = _CITY_STATE_ZIP_RE.subn("[ADDRESS_REDACTED]", working)
    _record("addresses", addr_label_count + street_count + zip_count)

    # 6. Explicit Name labels and top-of-resume standalone name header.
    working, name_label_count = _LABELED_NAME_RE.subn("[NAME_REDACTED]", working)
    working, header_name_count = _redact_top_name_lines(working)
    _record("names", name_label_count + header_name_count)

    return RedactionResult(redacted_text=working, summary=counts)
