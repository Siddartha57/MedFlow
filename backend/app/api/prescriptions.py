from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.responses import FileResponse
from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from app.api.dependencies import CurrentIdentity, get_current_doctor, get_current_identity
from app.database.database import get_db
from app.models import Doctor, Prescription
from app.schemas.domain import PrescriptionCreateRequest, PrescriptionResponse
from app.services import appointment_service, prescription_service


router = APIRouter(prefix="/prescriptions", tags=["prescriptions"])


@router.post("", response_model=PrescriptionResponse, status_code=status.HTTP_201_CREATED)
async def create_prescription(
    payload: PrescriptionCreateRequest,
    doctor: Doctor = Depends(get_current_doctor),
    db: Session = Depends(get_db),
) -> PrescriptionResponse:
    appointment = appointment_service.get_appointment_for_doctor(
        db,
        appointment_id=payload.appointment_id,
        doctor_id=doctor.id,
    )
    if not appointment:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Appointment not found for this doctor")
    prescription = await prescription_service.create_prescription(
        db,
        appointment=appointment,
        doctor_id=doctor.id,
        medication_details=payload.medication_details,
        instructions=payload.instructions,
    )
    return prescription_service.build_prescription_display(prescription)


@router.get("", response_model=list[PrescriptionResponse])
def list_prescriptions(
    identity: CurrentIdentity = Depends(get_current_identity),
    db: Session = Depends(get_db),
) -> list[PrescriptionResponse]:
    statement = select(Prescription).options(selectinload(Prescription.doctor), selectinload(Prescription.patient))
    if identity.role == "doctor":
        statement = statement.where(Prescription.doctor_id == identity.id)
    else:
        statement = statement.where(Prescription.patient_id == identity.id)
    statement = statement.order_by(Prescription.created_at.desc())
    return [prescription_service.build_prescription_display(item) for item in db.scalars(statement).all()]


@router.get("/{prescription_id}/pdf")
def get_prescription_pdf(
    prescription_id: int,
    identity: CurrentIdentity = Depends(get_current_identity),
    db: Session = Depends(get_db),
) -> FileResponse:
    prescription = db.get(Prescription, prescription_id)
    if not prescription or not prescription.pdf_path:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Prescription PDF not found")
    if identity.role == "doctor" and prescription.doctor_id != identity.id:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Prescription PDF not found")
    if identity.role == "patient" and prescription.patient_id != identity.id:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Prescription PDF not found")
    return FileResponse(prescription.pdf_path, media_type="application/pdf")


@router.get("/{prescription_id}", response_model=PrescriptionResponse)
def get_prescription(
    prescription_id: int,
    identity: CurrentIdentity = Depends(get_current_identity),
    db: Session = Depends(get_db),
) -> PrescriptionResponse:
    prescription = db.get(Prescription, prescription_id)
    if not prescription:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Prescription not found")
    if identity.role == "doctor" and prescription.doctor_id != identity.id:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Prescription not found")
    if identity.role == "patient" and prescription.patient_id != identity.id:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Prescription not found")
    return prescription_service.build_prescription_display(prescription)
