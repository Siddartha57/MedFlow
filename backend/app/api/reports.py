from pathlib import Path

from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile, status
from fastapi.responses import FileResponse
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.api.dependencies import CurrentIdentity, get_current_identity, get_current_patient
from app.database.database import get_db
from app.models import Appointment, DiagnosticTest, MedicalReport, Patient
from app.schemas.domain import ClinicalSummaryResponse, ReportResponse
from app.services import report_service


router = APIRouter(prefix="/reports", tags=["reports"])


@router.post("/upload", response_model=ReportResponse, status_code=status.HTTP_201_CREATED)
async def upload_report(
    file: UploadFile = File(...),
    appointment_id: int | None = Form(default=None),
    diagnostic_test_id: int | None = Form(default=None),
    patient: Patient = Depends(get_current_patient),
    db: Session = Depends(get_db),
) -> ReportResponse:
    if appointment_id is not None:
        appointment = db.get(Appointment, appointment_id)
        if not appointment or appointment.patient_id != patient.id:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Appointment not found")
    if diagnostic_test_id is not None:
        diagnostic_test = db.get(DiagnosticTest, diagnostic_test_id)
        if not diagnostic_test or diagnostic_test.patient_id != patient.id:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Diagnostic test not found")
        if appointment_id is None:
            appointment_id = diagnostic_test.appointment_id
    report = await report_service.save_report_upload(
        db,
        patient=patient,
        file=file,
        appointment_id=appointment_id,
        diagnostic_test_id=diagnostic_test_id,
    )
    return _serialize_report(db, report)


@router.get("", response_model=list[ReportResponse])
def list_reports(
    identity: CurrentIdentity = Depends(get_current_identity),
    db: Session = Depends(get_db),
) -> list[ReportResponse]:
    if identity.role == "patient":
        statement = select(MedicalReport).where(MedicalReport.patient_id == identity.id)
    else:
        statement = (
            select(MedicalReport)
            .join(Appointment, Appointment.id == MedicalReport.appointment_id)
            .where(Appointment.doctor_id == identity.id)
        )
    return [_serialize_report(db, report) for report in db.scalars(statement.order_by(MedicalReport.created_at.desc())).all()]


@router.get("/{report_id}", response_model=ReportResponse)
def get_report(
    report_id: int,
    identity: CurrentIdentity = Depends(get_current_identity),
    db: Session = Depends(get_db),
) -> ReportResponse:
    return _serialize_report(db, _get_report_for_identity(db, report_id=report_id, identity=identity))


@router.get("/{report_id}/file")
def get_report_file(
    report_id: int,
    identity: CurrentIdentity = Depends(get_current_identity),
    db: Session = Depends(get_db),
) -> FileResponse:
    report = _get_report_for_identity(db, report_id=report_id, identity=identity)
    path = Path(report.file_path)
    if not path.exists():
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Report file not found")
    media_type = "application/pdf" if path.suffix.lower() == ".pdf" else None
    return FileResponse(path, media_type=media_type, filename=path.name)


@router.post("/{report_id}/analyze", response_model=ReportResponse)
async def analyze_report(
    report_id: int,
    identity: CurrentIdentity = Depends(get_current_identity),
    db: Session = Depends(get_db),
) -> ReportResponse:
    report = _get_report_for_identity(db, report_id=report_id, identity=identity)
    return _serialize_report(db, await report_service.analyze_report(db, report=report))


@router.get("/{report_id}/clinical-summary", response_model=ClinicalSummaryResponse)
def get_report_clinical_summary(
    report_id: int,
    identity: CurrentIdentity = Depends(get_current_identity),
    db: Session = Depends(get_db),
) -> ClinicalSummaryResponse:
    report = _get_report_for_identity(db, report_id=report_id, identity=identity)
    patient = db.get(Patient, report.patient_id)
    if not patient:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Patient not found")
    return ClinicalSummaryResponse(**report_service.build_clinical_summary(db, patient=patient, report=report))


def _get_report_for_identity(db: Session, *, report_id: int, identity: CurrentIdentity) -> MedicalReport:
    report = db.get(MedicalReport, report_id)
    if not report:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Report not found")
    if identity.role == "patient" and report.patient_id == identity.id:
        return report
    if identity.role == "doctor" and report.appointment_id is not None:
        appointment = db.get(Appointment, report.appointment_id)
        if appointment and appointment.doctor_id == identity.id:
            return report
    raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Report not found")


def _serialize_report(db: Session, report: MedicalReport) -> dict:
    patient = db.get(Patient, report.patient_id)
    diagnostic_test = db.get(DiagnosticTest, report.diagnostic_test_id) if report.diagnostic_test_id else None
    path = Path(report.file_path)
    return {
        "id": report.id,
        "patient_id": report.patient_id,
        "patient_name": patient.name if patient else None,
        "patient_public_id": patient.patient_id if patient else None,
        "appointment_id": report.appointment_id,
        "diagnostic_test_id": report.diagnostic_test_id,
        "diagnostic_test_name": diagnostic_test.test_name if diagnostic_test else None,
        "diagnostic_test_status": diagnostic_test.status if diagnostic_test else None,
        "file_path": report.file_path,
        "file_name": path.name,
        "file_url": f"/api/reports/{report.id}/file",
        "content_type": "application/pdf" if path.suffix.lower() == ".pdf" else "application/octet-stream",
        "doctor_summary": report.doctor_summary,
        "patient_summary": report.patient_summary,
        "created_at": report.created_at,
    }
