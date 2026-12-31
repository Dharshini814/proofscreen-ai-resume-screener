"""Initial schema: jobs, resumes, screenings, requirement_results.

Revision ID: 0001_initial_schema
Revises:
Create Date: 2026-12-29 17:00:00
"""

from __future__ import annotations

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects import postgresql

# revision identifiers, used by Alembic.
revision: str = "0001_initial_schema"
down_revision: str | None = None
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def _json_type() -> sa.JSON:
    """Use JSONB on PostgreSQL for indexing/efficiency and plain JSON elsewhere."""
    return sa.JSON().with_variant(postgresql.JSONB(astext_type=sa.Text()), "postgresql")


def upgrade() -> None:
    op.create_table(
        "jobs",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("title", sa.String(length=200), nullable=False),
        sa.Column("description_text", sa.Text(), nullable=False),
        sa.Column("description_hash", sa.String(length=64), nullable=False),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.func.now(),
            nullable=False,
        ),
        sa.Column(
            "updated_at",
            sa.DateTime(timezone=True),
            server_default=sa.func.now(),
            nullable=False,
        ),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_jobs_created_at", "jobs", ["created_at"], unique=False)
    op.create_index("ix_jobs_description_hash", "jobs", ["description_hash"], unique=True)

    op.create_table(
        "resumes",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("filename", sa.String(length=255), nullable=False),
        sa.Column("content_type", sa.String(length=100), nullable=False),
        sa.Column("file_size_bytes", sa.Integer(), nullable=False),
        sa.Column("pdf_bytes", sa.LargeBinary(), nullable=False),
        sa.Column("extracted_text", sa.Text(), nullable=False),
        sa.Column("redacted_text", sa.Text(), nullable=False),
        sa.Column("redaction_summary", _json_type(), nullable=False),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.func.now(),
            nullable=False,
        ),
        sa.Column(
            "updated_at",
            sa.DateTime(timezone=True),
            server_default=sa.func.now(),
            nullable=False,
        ),
        sa.CheckConstraint("file_size_bytes > 0", name="ck_resumes_file_size_positive"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_resumes_created_at", "resumes", ["created_at"], unique=False)

    op.create_table(
        "screenings",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("job_id", sa.Uuid(), nullable=False),
        sa.Column("resume_id", sa.Uuid(), nullable=False),
        sa.Column("score", sa.Numeric(precision=5, scale=2), nullable=False),
        sa.Column("earned_points", sa.Numeric(precision=6, scale=2), nullable=False),
        sa.Column("max_points", sa.Numeric(precision=6, scale=2), nullable=False),
        sa.Column("verdict", sa.String(length=120), nullable=False),
        sa.Column("summary_reasoning", sa.Text(), nullable=False),
        sa.Column("strengths", _json_type(), nullable=False),
        sa.Column("gaps", _json_type(), nullable=False),
        sa.Column("interview_questions", _json_type(), nullable=False),
        sa.Column("model_name", sa.String(length=120), nullable=False),
        sa.Column("unverified_quote_count", sa.Integer(), server_default="0", nullable=False),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.func.now(),
            nullable=False,
        ),
        sa.Column(
            "updated_at",
            sa.DateTime(timezone=True),
            server_default=sa.func.now(),
            nullable=False,
        ),
        sa.CheckConstraint("score >= 0 AND score <= 100", name="ck_screenings_score_range"),
        sa.CheckConstraint("earned_points >= 0", name="ck_screenings_earned_nonneg"),
        sa.CheckConstraint("max_points >= 0", name="ck_screenings_max_nonneg"),
        sa.CheckConstraint(
            "unverified_quote_count >= 0", name="ck_screenings_unverified_nonneg"
        ),
        sa.ForeignKeyConstraint(["job_id"], ["jobs.id"], ondelete="CASCADE"),
        sa.ForeignKeyConstraint(["resume_id"], ["resumes.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_screenings_created_at", "screenings", ["created_at"], unique=False)
    op.create_index("ix_screenings_job_id", "screenings", ["job_id"], unique=False)
    op.create_index("ix_screenings_resume_id", "screenings", ["resume_id"], unique=False)
    op.create_index("ix_screenings_score", "screenings", ["score"], unique=False)
    op.create_index(
        "ix_screenings_job_score_created",
        "screenings",
        ["job_id", "score", "created_at"],
        unique=False,
    )

    op.create_table(
        "requirement_results",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("screening_id", sa.Uuid(), nullable=False),
        sa.Column("requirement_text", sa.Text(), nullable=False),
        sa.Column("importance", sa.String(length=20), nullable=False),
        sa.Column("status", sa.String(length=20), nullable=False),
        sa.Column("weight", sa.Integer(), nullable=False),
        sa.Column("credit", sa.Numeric(precision=3, scale=2), nullable=False),
        sa.Column("evidence_quote", sa.Text(), nullable=True),
        sa.Column("quote_verified", sa.Boolean(), server_default=sa.false(), nullable=False),
        sa.Column("reasoning", sa.Text(), nullable=False),
        sa.Column("sort_order", sa.Integer(), server_default="0", nullable=False),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.func.now(),
            nullable=False,
        ),
        sa.Column(
            "updated_at",
            sa.DateTime(timezone=True),
            server_default=sa.func.now(),
            nullable=False,
        ),
        sa.CheckConstraint(
            "importance IN ('must_have', 'nice_to_have')",
            name="ck_req_results_importance_valid",
        ),
        sa.CheckConstraint(
            "status IN ('met', 'partial', 'missing')",
            name="ck_req_results_status_valid",
        ),
        sa.CheckConstraint("weight IN (1, 3)", name="ck_req_results_weight_valid"),
        sa.CheckConstraint("credit IN (0, 0.5, 1)", name="ck_req_results_credit_valid"),
        sa.ForeignKeyConstraint(["screening_id"], ["screenings.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index(
        "ix_requirement_results_screening_id",
        "requirement_results",
        ["screening_id"],
        unique=False,
    )
    op.create_index(
        "ix_requirement_results_screening_sort",
        "requirement_results",
        ["screening_id", "sort_order"],
        unique=False,
    )


def downgrade() -> None:
    op.drop_index("ix_requirement_results_screening_sort", table_name="requirement_results")
    op.drop_index("ix_requirement_results_screening_id", table_name="requirement_results")
    op.drop_table("requirement_results")

    op.drop_index("ix_screenings_job_score_created", table_name="screenings")
    op.drop_index("ix_screenings_score", table_name="screenings")
    op.drop_index("ix_screenings_resume_id", table_name="screenings")
    op.drop_index("ix_screenings_job_id", table_name="screenings")
    op.drop_index("ix_screenings_created_at", table_name="screenings")
    op.drop_table("screenings")

    op.drop_index("ix_resumes_created_at", table_name="resumes")
    op.drop_table("resumes")

    op.drop_index("ix_jobs_description_hash", table_name="jobs")
    op.drop_index("ix_jobs_created_at", table_name="jobs")
    op.drop_table("jobs")
