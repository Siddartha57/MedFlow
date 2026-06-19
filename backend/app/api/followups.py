from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.api.dependencies import CurrentIdentity, get_current_identity, get_current_patient
from app.database.database import get_db
from app.models import FollowUp, Patient
from app.schemas.domain import FollowUpCreateRequest, FollowUpResponse, FollowUpUpdateRequest
from app.services import followup_service


router = APIRouter(prefix="/followups", tags=["followups"])


@router.post("", response_model=FollowUpResponse, status_code=status.HTTP_201_CREATED)
def create_followup(
    payload: FollowUpCreateRequest,
    patient: Patient = Depends(get_current_patient),
    db: Session = Depends(get_db),
) -> FollowUpResponse:
    return _serialize_followup(db, followup_service.create_followup(db, patient=patient, payload=payload))


@router.get("", response_model=list[FollowUpResponse])
def list_followups(
    identity: CurrentIdentity = Depends(get_current_identity),
    db: Session = Depends(get_db),
) -> list[FollowUpResponse]:
    if identity.role == "patient":
        followups = followup_service.list_patient_followups(db, patient_id=identity.id)
    else:
        followups = followup_service.list_doctor_followups(db, doctor_id=identity.id)
    return [_serialize_followup(db, followup) for followup in followups]


@router.patch("/{followup_id}", response_model=FollowUpResponse)
def update_followup(
    followup_id: int,
    payload: FollowUpUpdateRequest,
    patient: Patient = Depends(get_current_patient),
    db: Session = Depends(get_db),
) -> FollowUpResponse:
    followup = db.get(FollowUp, followup_id)
    if not followup or followup.patient_id != patient.id:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Follow-up not found")
    return _serialize_followup(db, followup_service.update_followup(db, followup=followup, payload=payload))


def _serialize_followup(db: Session, followup: FollowUp) -> dict:
    patient = db.get(Patient, followup.patient_id)
    return {
        "id": followup.id,
        "patient_id": followup.patient_id,
        "patient_name": patient.name if patient else None,
        "appointment_id": followup.appointment_id,
        "status": followup.status,
        "recovery_feedback": followup.recovery_feedback,
        "medication_completed": followup.medication_completed,
        "created_at": followup.created_at,
    }
