from datetime import datetime

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models import Doctor, DoctorAvailability
from app.schemas.domain import DoctorUpdateRequest


def list_doctors(db: Session, *, specialization: str | None = None) -> list[Doctor]:
    statement = select(Doctor).order_by(Doctor.name)
    if specialization:
        statement = statement.where(Doctor.specialization.ilike(f"%{specialization}%"))
    return list(db.scalars(statement).all())


def update_doctor_profile(db: Session, *, doctor: Doctor, payload: DoctorUpdateRequest) -> Doctor:
    for field, value in payload.model_dump(exclude_unset=True).items():
        setattr(doctor, field, value)
    db.add(doctor)
    db.commit()
    db.refresh(doctor)
    return doctor


def create_availability_slot(
    db: Session,
    *,
    doctor: Doctor,
    start_time: datetime,
    end_time: datetime,
) -> DoctorAvailability:
    if end_time <= start_time:
        raise ValueError("Availability end time must be after start time")

    slot = DoctorAvailability(doctor_id=doctor.id, start_time=start_time, end_time=end_time)
    db.add(slot)
    db.commit()
    db.refresh(slot)
    return slot


def delete_availability_slot(db: Session, *, doctor: Doctor, slot_id: int) -> bool:
    slot = db.get(DoctorAvailability, slot_id)
    if not slot or slot.doctor_id != doctor.id:
        return False
    if slot.is_booked:
        raise ValueError("Cannot delete a booked slot")
    db.delete(slot)
    db.commit()
    return True


def list_available_slots(db: Session, *, doctor_id: int) -> list[DoctorAvailability]:
    statement = (
        select(DoctorAvailability)
        .where(DoctorAvailability.doctor_id == doctor_id)
        .where(DoctorAvailability.is_booked.is_(False))
        .order_by(DoctorAvailability.start_time)
    )
    return list(db.scalars(statement).all())
