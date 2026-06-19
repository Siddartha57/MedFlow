from sqlalchemy import or_, select
from sqlalchemy.orm import Session

from app.core.security import create_access_token, hash_password, verify_password
from app.models import Doctor
from app.schemas.auth import DoctorRegisterRequest, TokenResponse


class DuplicateDoctorError(ValueError):
    pass


def register_doctor(db: Session, payload: DoctorRegisterRequest) -> Doctor:
    existing = db.scalar(
        select(Doctor).where(
            or_(
                Doctor.email == payload.email.lower(),
                Doctor.license_number == payload.license_number,
            )
        )
    )
    if existing:
        raise DuplicateDoctorError("Doctor email or license number already exists")

    doctor = Doctor(
        name=payload.name,
        email=payload.email.lower(),
        password_hash=hash_password(payload.password),
        specialization=payload.specialization,
        experience_years=payload.experience_years,
        license_number=payload.license_number,
        phone=payload.phone,
    )
    db.add(doctor)
    db.commit()
    db.refresh(doctor)
    return doctor


def authenticate_doctor(db: Session, *, email: str, password: str) -> Doctor | None:
    doctor = db.scalar(select(Doctor).where(Doctor.email == email.lower()))
    if not doctor or not verify_password(password, doctor.password_hash):
        return None
    return doctor


def build_token(*, subject: str, role: str) -> TokenResponse:
    token = create_access_token(subject=subject, claims={"role": role})
    return TokenResponse(access_token=token, role=role)
