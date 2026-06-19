from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.api.dependencies import CurrentIdentity, get_current_doctor, get_current_identity
from app.database.database import get_db
from app.models import Appointment, DiagnosticTest, Doctor, Patient
from app.schemas.domain import DiagnosticTestCreateRequest, DiagnosticTestResponse
from app.services import appointment_service, diagnostic_service


router = APIRouter(prefix="/diagnostic-tests", tags=["diagnostic-tests"])


@router.post("", response_model=DiagnosticTestResponse, status_code=status.HTTP_201_CREATED)
def order_diagnostic_test(
    payload: DiagnosticTestCreateRequest,
    doctor: Doctor = Depends(get_current_doctor),
    db: Session = Depends(get_db),
) -> DiagnosticTestResponse:
    appointment = appointment_service.get_appointment_for_doctor(
        db,
        appointment_id=payload.appointment_id,
        doctor_id=doctor.id,
    )
    if not appointment:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Appointment not found for this doctor")
    return diagnostic_service.order_test(
        db,
        appointment=appointment,
        doctor_id=doctor.id,
        test_name=payload.test_name,
    )


@router.get("", response_model=list[DiagnosticTestResponse])
def list_diagnostic_tests(
    identity: CurrentIdentity = Depends(get_current_identity),
    db: Session = Depends(get_db),
) -> list[DiagnosticTestResponse]:
    if identity.role == "patient":
        statement = select(DiagnosticTest).where(DiagnosticTest.patient_id == identity.id)
    else:
        statement = (
            select(DiagnosticTest)
            .join(Appointment, Appointment.id == DiagnosticTest.appointment_id)
            .where(Appointment.doctor_id == identity.id)
        )
    tests = db.scalars(statement.order_by(DiagnosticTest.created_at.desc())).all()
    return [_serialize_diagnostic_test(db, test) for test in tests]


def _serialize_diagnostic_test(db: Session, test: DiagnosticTest) -> dict:
    patient = db.get(Patient, test.patient_id)
    doctor = db.get(Doctor, test.ordered_by_doctor_id) if test.ordered_by_doctor_id else None
    return {
        "id": test.id,
        "patient_id": test.patient_id,
        "patient_name": patient.name if patient else None,
        "appointment_id": test.appointment_id,
        "test_name": test.test_name,
        "status": test.status,
        "ordered_by_doctor_id": test.ordered_by_doctor_id,
        "ordered_by_doctor_name": doctor.name if doctor else None,
        "created_at": test.created_at,
    }
