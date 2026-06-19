from sqlalchemy import select

from app.models import OtpVerification, Patient
from app.services.otp_service import create_otp_record


def test_doctor_registration_and_login(client) -> None:
    payload = {
        "name": "Dr. Asha Rao",
        "email": "asha@example.com",
        "password": "strong-password",
        "specialization": "Cardiology",
        "experience_years": 12,
        "license_number": "MED-12345",
        "phone": "+919999999999",
    }

    register_response = client.post("/api/auth/doctors/register", json=payload)

    assert register_response.status_code == 201
    register_body = register_response.json()
    assert register_body["doctor"]["email"] == "asha@example.com"
    assert register_body["token"]["role"] == "doctor"
    assert register_body["token"]["access_token"]

    login_response = client.post(
        "/api/auth/doctors/login",
        json={"email": payload["email"], "password": payload["password"]},
    )

    assert login_response.status_code == 200
    assert login_response.json()["doctor"]["license_number"] == "MED-12345"


def test_duplicate_doctor_registration_is_rejected(client) -> None:
    payload = {
        "name": "Dr. Asha Rao",
        "email": "asha@example.com",
        "password": "strong-password",
        "specialization": "Cardiology",
        "experience_years": 12,
        "license_number": "MED-12345",
        "phone": "+919999999999",
    }

    assert client.post("/api/auth/doctors/register", json=payload).status_code == 201

    duplicate_response = client.post("/api/auth/doctors/register", json=payload)

    assert duplicate_response.status_code == 409


def test_patient_otp_verification_creates_patient(client, db_session) -> None:
    _, otp = create_otp_record(db_session, email="patient@example.com", otp="123456")

    response = client.post(
        "/api/auth/patients/verify-otp",
        json={"email": "patient@example.com", "otp": otp},
    )

    assert response.status_code == 200
    body = response.json()
    assert body["patient"]["patient_id"] == "PAT-2026-000001"
    assert body["token"]["role"] == "patient"

    patient = db_session.scalar(select(Patient).where(Patient.email == "patient@example.com"))
    otp_record = db_session.scalar(select(OtpVerification).where(OtpVerification.email == "patient@example.com"))
    assert patient is not None
    assert otp_record is not None
    assert otp_record.consumed_at is not None


def test_invalid_patient_otp_is_rejected(client, db_session) -> None:
    create_otp_record(db_session, email="patient@example.com", otp="123456")

    response = client.post(
        "/api/auth/patients/verify-otp",
        json={"email": "patient@example.com", "otp": "000000"},
    )

    assert response.status_code == 401

