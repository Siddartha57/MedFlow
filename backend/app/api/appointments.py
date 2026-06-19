from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.api.dependencies import CurrentIdentity, get_current_doctor, get_current_identity, get_current_patient
from app.database.database import get_db
from app.models import DiagnosticTest, Doctor, MedicalReport, Patient
from app.schemas.domain import (
    AppointmentCreateRequest,
    AppointmentDetailResponse,
    AppointmentResponse,
    AppointmentStatusUpdateRequest,
)
from app.services import appointment_service


router = APIRouter(prefix="/appointments", tags=["appointments"])


@router.post("", response_model=AppointmentResponse, status_code=status.HTTP_201_CREATED)
def book_appointment(
    payload: AppointmentCreateRequest,
    patient: Patient = Depends(get_current_patient),
    db: Session = Depends(get_db),
) -> AppointmentResponse:
    try:
        return appointment_service.book_slot(db, patient=patient, slot_id=payload.slot_id, reason=payload.reason)
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc)) from exc


@router.get("", response_model=list[AppointmentResponse])
def list_appointments(
    identity: CurrentIdentity = Depends(get_current_identity),
    db: Session = Depends(get_db),
) -> list[AppointmentResponse]:
    if identity.role == "patient":
        return appointment_service.list_patient_appointments(db, patient_id=identity.id)
    return appointment_service.list_doctor_appointments(db, doctor_id=identity.id)


@router.get("/{appointment_id}", response_model=AppointmentDetailResponse)
def get_appointment(
    appointment_id: int,
    identity: CurrentIdentity = Depends(get_current_identity),
    db: Session = Depends(get_db),
) -> AppointmentDetailResponse:
    appointment = appointment_service.get_appointment_by_id(db, appointment_id=appointment_id)
    if not appointment:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Appointment not found")
    if identity.role == "patient" and appointment.patient_id != identity.id:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Appointment not found")
    if identity.role == "doctor" and appointment.doctor_id != identity.id:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Appointment not found")
    patient = db.get(Patient, appointment.patient_id)
    diagnostic_tests = db.scalars(
        select(DiagnosticTest).where(DiagnosticTest.appointment_id == appointment.id)
    ).all()
    reports = db.scalars(
        select(MedicalReport).where(MedicalReport.appointment_id == appointment.id)
    ).all()
    return {
        "id": appointment.id,
        "patient_id": appointment.patient_id,
        "doctor_id": appointment.doctor_id,
        "scheduled_at": appointment.scheduled_at,
        "status": appointment.status,
        "reason": appointment.reason,
        "triage_level": appointment.triage_level,
        "patient": patient,
        "patient_history": patient.history if patient else None,
        "diagnostic_tests": diagnostic_tests,
        "reports": reports,
    }


@router.patch("/{appointment_id}/status", response_model=AppointmentDetailResponse)
def update_appointment_status(
    appointment_id: int,
    payload: AppointmentStatusUpdateRequest,
    doctor: Doctor = Depends(get_current_doctor),
    db: Session = Depends(get_db),
) -> AppointmentDetailResponse:
    appointment = appointment_service.get_appointment_for_doctor(
        db, appointment_id=appointment_id, doctor_id=doctor.id
    )
    if not appointment:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Appointment not found for this doctor")
    try:
        return appointment_service.update_appointment_status(db, appointment=appointment, new_status=payload.status)
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc)) from exc
