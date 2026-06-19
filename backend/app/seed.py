from datetime import datetime, timedelta, timezone

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.security import hash_password
from app.database.database import Base, SessionLocal, engine
from app.models import Doctor, DoctorAvailability


SAMPLE_DOCTORS = [
    {
        "name": "Dr. Asha Rao",
        "email": "asha.rao@medflow.local",
        "password": "Password123!",
        "specialization": "Cardiology",
        "experience_years": 12,
        "license_number": "MFD-CARD-001",
        "phone": "+910000000001",
    },
    {
        "name": "Dr. Vikram Mehta",
        "email": "vikram.mehta@medflow.local",
        "password": "Password123!",
        "specialization": "Pulmonology",
        "experience_years": 9,
        "license_number": "MFD-PULM-001",
        "phone": "+910000000002",
    },
    {
        "name": "Dr. Neha Iyer",
        "email": "neha.iyer@medflow.local",
        "password": "Password123!",
        "specialization": "General Medicine",
        "experience_years": 7,
        "license_number": "MFD-GEN-001",
        "phone": "+910000000003",
    },
]


def seed_database(db: Session) -> None:
    for index, payload in enumerate(SAMPLE_DOCTORS):
        doctor = db.scalar(select(Doctor).where(Doctor.email == payload["email"]))
        if not doctor:
            doctor = Doctor(
                name=payload["name"],
                email=payload["email"],
                password_hash=hash_password(payload["password"]),
                specialization=payload["specialization"],
                experience_years=payload["experience_years"],
                license_number=payload["license_number"],
                phone=payload["phone"],
            )
            db.add(doctor)
            db.commit()
            db.refresh(doctor)

        existing_slots = db.scalar(
            select(DoctorAvailability).where(DoctorAvailability.doctor_id == doctor.id)
        )
        if existing_slots:
            continue

        start = datetime.now(timezone.utc).replace(minute=0, second=0, microsecond=0) + timedelta(
            days=1,
            hours=index,
        )
        for offset in range(3):
            slot_start = start + timedelta(hours=offset)
            db.add(
                DoctorAvailability(
                    doctor_id=doctor.id,
                    start_time=slot_start,
                    end_time=slot_start + timedelta(minutes=30),
                )
            )
        db.commit()


def main() -> None:
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        seed_database(db)
    finally:
        db.close()


if __name__ == "__main__":
    main()

