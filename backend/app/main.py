import logging

from fastapi import Depends, FastAPI
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import text
from sqlalchemy.orm import Session

from app.api.agents import router as agents_router
from app.api.appointments import router as appointments_router
from app.api.auth import router as auth_router
from app.api.diagnostics import router as diagnostics_router
from app.api.doctors import router as doctors_router
from app.api.followups import router as followups_router
from app.api.patients import router as patients_router
from app.api.prescriptions import router as prescriptions_router
from app.api.reports import router as reports_router
from app.core.config import settings
from app.database.database import get_db

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s %(levelname)-8s [%(name)s] %(message)s",
    datefmt="%Y-%m-%d %H:%M:%S",
)
logger = logging.getLogger("medflow")

app = FastAPI(title=settings.app_name)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth_router, prefix="/api")
app.include_router(doctors_router, prefix="/api")
app.include_router(patients_router, prefix="/api")
app.include_router(appointments_router, prefix="/api")
app.include_router(diagnostics_router, prefix="/api")
app.include_router(prescriptions_router, prefix="/api")
app.include_router(reports_router, prefix="/api")
app.include_router(followups_router, prefix="/api")
app.include_router(agents_router, prefix="/api")


@app.get("/health")
def health_check(db: Session = Depends(get_db)) -> dict[str, str]:
    try:
        db.execute(text("SELECT 1"))
        db_status = "connected"
    except Exception:
        db_status = "unavailable"
    return {"status": "ok", "database": db_status}
