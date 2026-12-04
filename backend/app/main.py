from __future__ import annotations

from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.routes import alerts_followups, analytics, anemia, auth, children, growth, mcp, mcp_card, nutrition, reports, sync
from app.core.config import get_settings
from app.database.seed import seed_database
from app.database.session import Base, SessionLocal, engine


@asynccontextmanager
async def lifespan(_app: FastAPI):
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        seed_database(db)
    finally:
        db.close()
    yield


settings = get_settings()

app = FastAPI(
    title="POSHANPULSE API",
    description=(
        "Smart Nutrition & Growth Intelligence Platform for Anganwadi and School Children. "
        "Prototype decision-support system using WHO Child Growth Standards (2006), WHO Growth Reference (2007), "
        "and WHO Haemoglobin Cutoffs (2024). Not a clinical diagnostic device."
    ),
    version=settings.APP_VERSION,
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origin_list + ["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router)
app.include_router(children.router)
app.include_router(growth.router)
app.include_router(nutrition.router)
app.include_router(anemia.router)
app.include_router(alerts_followups.router)
app.include_router(analytics.router)
app.include_router(reports.router)
app.include_router(sync.router)
app.include_router(mcp_card.router)
app.include_router(mcp.router)


@app.get("/api/health")
def health_check():
    return {
        "status": "ok",
        "app": settings.APP_NAME,
        "version": settings.APP_VERSION,
        "demo_mode": settings.DEMO_MODE,
        "disclaimer": "Hackathon prototype for screening & monitoring decision support; not a substitute for clinical assessment.",
    }
