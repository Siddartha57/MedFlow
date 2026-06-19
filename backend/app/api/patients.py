from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.api.dependencies import get_current_patient
from app.database.database import get_db
from app.models import Patient
from app.schemas.domain import (
    NotificationResponse,
    PatientHistoryResponse,
    PatientHistoryUpsertRequest,
    PatientProfileResponse,
    PatientUpdateRequest,
)
from app.services import history_service, notification_service


router = APIRouter(prefix="/patients", tags=["patients"])


@router.get("/me", response_model=PatientProfileResponse)
def get_my_profile(patient: Patient = Depends(get_current_patient)) -> PatientProfileResponse:
    return patient


@router.patch("/me", response_model=PatientProfileResponse)
def update_my_profile(
    payload: PatientUpdateRequest,
    patient: Patient = Depends(get_current_patient),
    db: Session = Depends(get_db),
) -> PatientProfileResponse:
    return history_service.update_patient_profile(db, patient=patient, payload=payload)


@router.get("/me/history", response_model=PatientHistoryResponse)
def get_my_history(patient: Patient = Depends(get_current_patient)) -> PatientHistoryResponse:
    if not patient.history:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Patient history not found")
    return patient.history


@router.put("/me/history", response_model=PatientHistoryResponse)
def upsert_my_history(
    payload: PatientHistoryUpsertRequest,
    patient: Patient = Depends(get_current_patient),
    db: Session = Depends(get_db),
) -> PatientHistoryResponse:
    return history_service.upsert_patient_history(db, patient=patient, payload=payload)


@router.get("/me/notifications", response_model=list[NotificationResponse])
def list_my_notifications(
    patient: Patient = Depends(get_current_patient),
    db: Session = Depends(get_db),
) -> list[NotificationResponse]:
    return notification_service.list_notifications_for_email(db, recipient_email=patient.email)

