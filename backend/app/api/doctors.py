from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from app.api.dependencies import get_current_doctor
from app.database.database import get_db
from app.models import Doctor
from app.schemas.domain import (
    AvailabilityCreateRequest,
    AvailabilityResponse,
    DoctorListItem,
    DoctorProfileResponse,
    DoctorQueueItem,
    DoctorUpdateRequest,
)
from app.services import appointment_service, doctor_service


router = APIRouter(prefix="/doctors", tags=["doctors"])


@router.get("", response_model=list[DoctorListItem])
def list_doctors(
    specialization: str | None = Query(default=None),
    db: Session = Depends(get_db),
) -> list[DoctorListItem]:
    return doctor_service.list_doctors(db, specialization=specialization)


@router.get("/me", response_model=DoctorProfileResponse)
def get_my_profile(doctor: Doctor = Depends(get_current_doctor)) -> DoctorProfileResponse:
    return doctor


@router.patch("/me", response_model=DoctorProfileResponse)
def update_my_profile(
    payload: DoctorUpdateRequest,
    doctor: Doctor = Depends(get_current_doctor),
    db: Session = Depends(get_db),
) -> DoctorProfileResponse:
    return doctor_service.update_doctor_profile(db, doctor=doctor, payload=payload)


@router.post("/me/availability", response_model=AvailabilityResponse, status_code=status.HTTP_201_CREATED)
def create_my_availability(
    payload: AvailabilityCreateRequest,
    doctor: Doctor = Depends(get_current_doctor),
    db: Session = Depends(get_db),
) -> AvailabilityResponse:
    try:
        return doctor_service.create_availability_slot(
            db,
            doctor=doctor,
            start_time=payload.start_time,
            end_time=payload.end_time,
        )
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc)) from exc


@router.delete("/me/availability/{slot_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_my_availability(
    slot_id: int,
    doctor: Doctor = Depends(get_current_doctor),
    db: Session = Depends(get_db),
) -> None:
    try:
        deleted = doctor_service.delete_availability_slot(db, doctor=doctor, slot_id=slot_id)
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc)) from exc
    if not deleted:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Availability slot not found")


@router.get("/{doctor_id}/availability", response_model=list[AvailabilityResponse])
def list_doctor_availability(doctor_id: int, db: Session = Depends(get_db)) -> list[AvailabilityResponse]:
    return doctor_service.list_available_slots(db, doctor_id=doctor_id)


@router.get("/me/queue", response_model=list[DoctorQueueItem])
def get_my_queue(
    doctor: Doctor = Depends(get_current_doctor),
    db: Session = Depends(get_db),
) -> list[DoctorQueueItem]:
    return appointment_service.list_doctor_appointments(db, doctor_id=doctor.id)
