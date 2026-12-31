"""Root /api/v1 router aggregating all feature routers."""

from __future__ import annotations

from fastapi import APIRouter

from app.routers import health, jobs, screenings

api_router = APIRouter(prefix="/api/v1")
api_router.include_router(health.router)
api_router.include_router(screenings.router)
api_router.include_router(jobs.router)
