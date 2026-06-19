from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.models import Patient


def generate_patient_id(db: Session) -> str:
    max_id = db.scalar(select(func.max(Patient.id))) or 0
    return f"PAT-2026-{max_id + 1:06d}"


def get_or_create_patient(db: Session, *, email: str) -> Patient:
    normalized_email = email.lower()
    patient = db.scalar(select(Patient).where(Patient.email == normalized_email))
    if patient:
        return patient

    for attempt in range(3):
        try:
            patient = Patient(email=normalized_email, patient_id=generate_patient_id(db))
            db.add(patient)
            db.commit()
            db.refresh(patient)
            return patient
        except IntegrityError:
            db.rollback()
            existing = db.scalar(select(Patient).where(Patient.email == normalized_email))
            if existing:
                return existing

    patient = Patient(email=normalized_email, patient_id=generate_patient_id(db))
    db.add(patient)
    db.commit()
    db.refresh(patient)
    return patient
