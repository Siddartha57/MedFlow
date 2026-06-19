from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models import Appointment, FollowUp, Patient
from app.schemas.domain import FollowUpCreateRequest, FollowUpUpdateRequest


def create_followup(db: Session, *, patient: Patient, payload: FollowUpCreateRequest) -> FollowUp:
    appointment_id = payload.appointment_id
    if appointment_id is None:
        appointment_id = db.scalar(
            select(Appointment.id)
            .where(Appointment.patient_id == patient.id)
            .order_by(Appointment.created_at.desc())
        )
    followup = FollowUp(
        patient_id=patient.id,
        appointment_id=appointment_id,
        recovery_feedback=payload.recovery_feedback,
        medication_completed=payload.medication_completed,
    )
    db.add(followup)
    db.commit()
    db.refresh(followup)
    return followup


def list_patient_followups(db: Session, *, patient_id: int) -> list[FollowUp]:
    statement = select(FollowUp).where(FollowUp.patient_id == patient_id).order_by(FollowUp.created_at.desc())
    return list(db.scalars(statement).all())


def list_doctor_followups(db: Session, *, doctor_id: int) -> list[FollowUp]:
    statement = (
        select(FollowUp)
        .join(Appointment, Appointment.id == FollowUp.appointment_id)
        .where(Appointment.doctor_id == doctor_id)
        .order_by(FollowUp.created_at.desc())
    )
    return list(db.scalars(statement).all())


def update_followup(
    db: Session,
    *,
    followup: FollowUp,
    payload: FollowUpUpdateRequest,
) -> FollowUp:
    for field, value in payload.model_dump(exclude_unset=True).items():
        setattr(followup, field, value)
    db.add(followup)
    db.commit()
    db.refresh(followup)
    return followup
