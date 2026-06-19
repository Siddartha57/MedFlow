from pathlib import Path
import sys


APP_DIR = Path(__file__).resolve().parent
BACKEND_DIR = APP_DIR.parent
if str(APP_DIR) in sys.path:
    sys.path.remove(str(APP_DIR))
sys.path.insert(0, str(BACKEND_DIR))

from sqlalchemy import select, text

from app.database.database import SessionLocal
from app.main import app
from app.models import Doctor, DoctorAvailability


def run_smoke_check() -> None:
    db = SessionLocal()
    try:
        version = db.execute(text("SELECT version_num FROM alembic_version")).scalar_one()
        doctors = db.scalars(select(Doctor).order_by(Doctor.name)).all()
        slots = db.scalars(select(DoctorAvailability).where(DoctorAvailability.is_booked.is_(False))).all()

        print(f"app={app.title}")
        print(f"migration={version}")
        print(f"sample_doctors={len(doctors)}")
        print(f"available_slots={len(slots)}")

        if not doctors:
            raise RuntimeError("No doctors found. Run backend/app/seed.py.")
        if not slots:
            raise RuntimeError("No available slots found. Run backend/app/seed.py.")
    finally:
        db.close()


if __name__ == "__main__":
    run_smoke_check()
