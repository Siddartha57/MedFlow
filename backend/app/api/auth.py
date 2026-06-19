from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.database.database import get_db
from app.schemas.auth import (
    DoctorAuthResponse,
    DoctorLoginRequest,
    DoctorRegisterRequest,
    PatientAuthResponse,
    PatientOtpRequest,
    PatientOtpResponse,
    PatientOtpVerifyRequest,
)
from app.services import auth_service, otp_service, patient_service
from app.services.email_service import email_service


router = APIRouter(prefix="/auth", tags=["auth"])


@router.post("/doctors/register", response_model=DoctorAuthResponse, status_code=status.HTTP_201_CREATED)
def register_doctor(payload: DoctorRegisterRequest, db: Session = Depends(get_db)) -> DoctorAuthResponse:
    try:
        doctor = auth_service.register_doctor(db, payload)
    except auth_service.DuplicateDoctorError as exc:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail=str(exc)) from exc

    token = auth_service.build_token(subject=f"doctor:{doctor.id}", role="doctor")
    return DoctorAuthResponse(doctor=doctor, token=token)


@router.post("/doctors/login", response_model=DoctorAuthResponse)
def login_doctor(payload: DoctorLoginRequest, db: Session = Depends(get_db)) -> DoctorAuthResponse:
    doctor = auth_service.authenticate_doctor(db, email=str(payload.email), password=payload.password)
    if not doctor:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid email or password")

    token = auth_service.build_token(subject=f"doctor:{doctor.id}", role="doctor")
    return DoctorAuthResponse(doctor=doctor, token=token)


@router.post("/patients/request-otp", response_model=PatientOtpResponse)
async def request_patient_otp(
    payload: PatientOtpRequest,
    db: Session = Depends(get_db),
) -> PatientOtpResponse:
    _, plain_otp = otp_service.create_otp_record(db, email=str(payload.email))
    await email_service.send_otp(recipient_email=str(payload.email), otp=plain_otp)
    return PatientOtpResponse(email=payload.email, otp_sent=True)


@router.post("/patients/verify-otp", response_model=PatientAuthResponse)
def verify_patient_otp(payload: PatientOtpVerifyRequest, db: Session = Depends(get_db)) -> PatientAuthResponse:
    otp_record = otp_service.consume_valid_otp(db, email=str(payload.email), otp=payload.otp)
    if not otp_record:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid or expired OTP")

    patient = patient_service.get_or_create_patient(db, email=str(payload.email))
    token = auth_service.build_token(subject=f"patient:{patient.id}", role="patient")
    return PatientAuthResponse(patient=patient, token=token)
