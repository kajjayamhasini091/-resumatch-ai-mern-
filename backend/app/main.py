"""ResuMatch AI FastAPI application entrypoint."""

from contextlib import asynccontextmanager
from typing import Any

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.config import settings
from app.database import Base, SessionLocal, engine
from app.routers import analysis, auth, career, profile, resumes
from app.services.ai_service import check_ollama_status
from app.services.template_engine import seed_default_templates


@asynccontextmanager
async def lifespan(_app: FastAPI):
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        seed_default_templates(db)
    finally:
        db.close()
    yield


app = FastAPI(
    title=settings.APP_NAME,
    version=settings.APP_VERSION,
    description="Free-first student profile, ATS resume builder, weakness analyzer & career roadmap platform.",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router)
app.include_router(profile.router)
app.include_router(resumes.router)
app.include_router(analysis.router)
app.include_router(career.router)


@app.get("/api/health")
def health_check() -> dict[str, Any]:
    return {
        "status": "ok",
        "app": settings.APP_NAME,
        "version": settings.APP_VERSION,
        "database_backend": "postgresql" if settings.DATABASE_URL.startswith("postgresql") else "sqlite",
        "ollama": check_ollama_status(),
        "tika_configured": bool(settings.TIKA_SERVER_URL),
    }
