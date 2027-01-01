# ProofScreen — Evidence-Based AI Resume Screener

An explainable, recruiter-ready AI resume screening web app. Upload a **sample PDF resume** and paste a **job description** to get a calibrated **AI-generated match score** (`0–100%`) with reasoning, strengths, skill gaps, and **supporting resume quotes verified verbatim in Python**.

> **Live Demo:** https://proofscreen-ai-resume-screener.vercel.app/  
> **Backend API Health:** https://proofscreen-ai-resume-screener.onrender.com/api/v1/health  
> **API Docs:** https://proofscreen-ai-resume-screener.onrender.com/docs

> **Public Demo Notice:** This project has no login system. Upload **sample resumes only**—never real personal documents. Automated PII redaction is **best-effort**.

---

## Architecture

```mermaid
flowchart LR
    U[Recruiter Browser] --> FE["React + TypeScript + Vite<br/>(Vercel)"]
    FE -->|REST /api/v1| API["FastAPI Backend<br/>(Render)"]
    API --> PDF["PDF Validation &<br/>Text Extraction (pypdf)"]
    PDF --> PII["Best-Effort PII &<br/>Demographic Redaction"]
    PII --> LLM["Google Gemini API<br/>(Structured JSON, GEMINI_MODEL)"]
    LLM --> SCORE["Quote Verifier &<br/>Requirement Coverage Breakdown"]
    SCORE --> DB[("PostgreSQL<br/>(Render)")]
    DB --> API
```

### Standout Features

1. **Evidence for every judgement** — Requirements extracted from the job description are marked `must_have` or `nice_to_have`. Each gets `met`, `partial`, or `missing` with an exact supporting quote checked verbatim (after whitespace/Unicode normalization) against the redacted resume text. Missing or hallucinated quotes are flagged in the UI.
2. **AI match score + transparent requirement coverage** — Google Gemini generates a calibrated `0–100%` `match_score` with reasoning based on holistic fit and requirement depth. Python also computes a supporting coverage breakdown (`must_have = 3`, `nice_to_have = 1`; `met = 1.0`, `partial = 0.5`, `missing = 0.0`) so recruiters can inspect every point.
3. **Fairer screening (best-effort)** — Strips detectable names, emails, phones, social links, addresses, ages, genders, pronouns, and photo references **before** calling Gemini. Embedded PDF images are dropped by text-only extraction. Redaction metadata stores **counts only**.
4. **Targeted interview questions** — Generates practical, skill-based interview questions focused on each candidate's identified gaps, with one-click copy.
5. **Candidate ranking & inline resume viewer** — Unified Ranking leaderboard ordered by highest score and fewest unverified quotes with a job-role filter, plus an inline PDF viewer modal loading the original resume stored in PostgreSQL.

---

## Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React 18, TypeScript (strict), Vite, Tailwind CSS, TanStack Query v5, React Router v6 |
| **Backend** | Python 3.11+, FastAPI, Pydantic v2, SQLAlchemy 2, Alembic, `psycopg` v3, `pypdf`, `slowapi`, `httpx` |
| **AI** | Google Gemini API (`google-genai` SDK) with structured JSON schema output (`GEMINI_MODEL`) |
| **Database** | PostgreSQL (local or Render PostgreSQL) |
| **Quality** | Ruff, pytest (Gemini mocked), ESLint, Prettier, GitHub Actions CI |
| **Deployment** | Vercel (frontend), Render (backend & PostgreSQL) |

---

## API Endpoints (`/api/v1`)

| Method | Path | Description |
| :--- | :--- | :--- |
| `GET` | `/api/v1/health` | Service and PostgreSQL health check |
| `POST` | `/api/v1/screenings` | Upload PDF + job description (rate-limited, max 5 MB) |
| `GET` | `/api/v1/screenings` | Paginated screening history (no PDF blobs or raw text) |
| `GET` | `/api/v1/screenings/{id}` | Full breakdown, evidence quotes, verification flags, interview questions |
| `GET` | `/api/v1/screenings/{id}/resume` | Inline PDF stream of the stored candidate resume |
| `DELETE` | `/api/v1/screenings/{id}` | Delete screening and clean up orphaned resume/job rows |
| `GET` | `/api/v1/rankings?role=` | Unified candidate ranking leaderboard with optional role filter |
| `GET` | `/api/v1/jobs/{job_id}/ranking` | Ranked candidates for a specific job description |

---

## Local Development Setup

### 1. Environment Variables

Copy `.env.example` to `.env` in the repository root and set your values:

```env
DATABASE_URL=postgresql+psycopg://postgres:postgres@localhost:5432/resume_screener
GEMINI_API_KEY=your_gemini_api_key_from_google_ai_studio
GEMINI_MODEL=gemini-3.5-flash-lite
FRONTEND_ORIGINS=http://localhost:5173,http://127.0.0.1:5173
VITE_API_BASE_URL=http://localhost:8000/api/v1
```

Get a free Gemini API key from [Google AI Studio](https://aistudio.google.com/apikey).

### 2. Database

Create a local PostgreSQL database named `resume_screener`:

```powershell
psql -U postgres -c "CREATE DATABASE resume_screener;"
```

### 3. Backend

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -e ".[dev]"
alembic upgrade head
uvicorn app.main:app --reload --reload-dir app
```

API docs will be available at `http://localhost:8000/docs`.

### 4. Frontend

In a second terminal:

```powershell
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173`.

---

## Testing & Linting

### Backend
```powershell
cd backend
pytest -v
ruff check .
```

### Frontend
```powershell
cd frontend
npm run format:check
npm run lint
npm run typecheck
npm run build
```

---

## Deployment (Render + Vercel)

1. **Database — Render PostgreSQL**
   - Create a free PostgreSQL database on [Render](https://render.com) and copy its **Internal Database URL** (or External Database URL if connecting from outside Render).
   - The backend automatically converts `postgres://` / `postgresql://` to `postgresql+psycopg://`.

2. **Backend — Render**
   - Connect your GitHub repo to [Render](https://render.com) and deploy using the included `render.yaml` Blueprint (or create a Python Web Service with Root Directory `backend`).
   - Set environment variables: `DATABASE_URL`, `GEMINI_API_KEY`, `GEMINI_MODEL`, and `FRONTEND_ORIGINS` (`https://proofscreen-ai-resume-screener.vercel.app`).
   - Build command: `pip install --upgrade pip && pip install .`
   - Start command: `alembic upgrade head && uvicorn app.main:app --host 0.0.0.0 --port $PORT`

3. **Frontend — Vercel**
   - Import the repo into [Vercel](https://vercel.com) with Root Directory `frontend`.
   - Set `VITE_API_BASE_URL` to `https://proofscreen-ai-resume-screener.onrender.com/api/v1`.
   - `frontend/vercel.json` handles SPA client-side routing automatically.

---

## Security Highlights

- Real PDF magic-byte validation (`%PDF-`), 5 MB size cap, stream read cap (`max_size + 1`), and clear errors for empty, scanned, encrypted, and corrupt files.
- Prompt-injection defenses: XML delimiter escaping + explicit untrusted-data instructions.
- Gemini timeouts, exponential backoff retries with jitter, and strict Pydantic v2 validation.
- Rate limiting (`slowapi`), strict CORS allow-list, secrets strictly in `.env`, and zero logging of resume content or raw PII.
