from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models import Appointment, AppointmentStatus, DoctorAvailability, Patient
from app.services import notification_service

VALID_STATUS_TRANSITIONS = {
    AppointmentStatus.REQUESTED.value: {AppointmentStatus.SCHEDULED.value, AppointmentStatus.CANCELLED.value},
    AppointmentStatus.SCHEDULED.value: {AppointmentStatus.COMPLETED.value, AppointmentStatus.CANCELLED.value},
    AppointmentStatus.COMPLETED.value: set(),
    AppointmentStatus.CANCELLED.value: set(),
}


def book_slot(db: Session, *, patient: Patient, slot_id: int, reason: str) -> Appointment:
    slot = db.get(DoctorAvailability, slot_id)
    if not slot:
        raise ValueError("Availability slot not found")
    if slot.is_booked:
        raise ValueError("Availability slot is already booked")

    slot.is_booked = True
    appointment = Appointment(
        patient_id=patient.id,
        doctor_id=slot.doctor_id,
        scheduled_at=slot.start_time,
        status=AppointmentStatus.SCHEDULED.value,
        reason=reason,
    )
    db.add(slot)
    db.add(appointment)
    db.commit()
    db.refresh(appointment)
    notification_service.log_notification(
        db,
        recipient_email=patient.email,
        notification_type="appointment_confirmation",
        subject="MedFlow appointment booked",
        status="sent",
    )
    return appointment


def get_appointment_for_doctor(db: Session, *, appointment_id: int, doctor_id: int) -> Appointment | None:
    return db.scalar(
        select(Appointment)
        .where(Appointment.id == appointment_id)
        .where(Appointment.doctor_id == doctor_id)
    )


def get_appointment_by_id(db: Session, *, appointment_id: int) -> Appointment | None:
    return db.get(Appointment, appointment_id)


def update_appointment_status(db: Session, *, appointment: Appointment, new_status: str) -> Appointment:
    allowed = VALID_STATUS_TRANSITIONS.get(appointment.status, set())
    if new_status not in allowed:
        raise ValueError(f"Cannot transition from '{appointment.status}' to '{new_status}'")
    appointment.status = new_status
    db.add(appointment)
    db.commit()
    db.refresh(appointment)
    return appointment


def list_patient_appointments(db: Session, *, patient_id: int) -> list[Appointment]:
    statement = select(Appointment).where(Appointment.patient_id == patient_id).order_by(Appointment.created_at.desc())
    return list(db.scalars(statement).all())


def list_doctor_appointments(db: Session, *, doctor_id: int) -> list[Appointment]:
    statement = select(Appointment).where(Appointment.doctor_id == doctor_id).order_by(Appointment.created_at.desc())
    return list(db.scalars(statement).all())
