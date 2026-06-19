from sqlalchemy.orm import Session

from app.models import Patient, PatientHistory
from app.schemas.domain import PatientHistoryUpsertRequest, PatientUpdateRequest


def update_patient_profile(db: Session, *, patient: Patient, payload: PatientUpdateRequest) -> Patient:
    for field, value in payload.model_dump(exclude_unset=True).items():
        setattr(patient, field, value)
    db.add(patient)
    db.commit()
    db.refresh(patient)
    return patient


def upsert_patient_history(
    db: Session,
    *,
    patient: Patient,
    payload: PatientHistoryUpsertRequest,
) -> PatientHistory:
    history = patient.history or PatientHistory(patient_id=patient.id)
    for field, value in payload.model_dump(exclude_unset=True).items():
        setattr(history, field, value)
    db.add(history)
    db.commit()
    db.refresh(history)
    return history

