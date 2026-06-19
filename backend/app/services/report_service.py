from pathlib import Path

from fastapi import UploadFile
from sqlalchemy.orm import Session

from app.agents.clinical_summary_agent import clinical_summary_agent
from app.agents.report_analysis_agent import report_analysis_agent
from app.core.config import settings
from app.models import Appointment, DiagnosticTest, MedicalReport, Patient, TestStatus


def _upload_dir() -> Path:
    return Path(settings.upload_dir)


async def save_report_upload(
    db: Session,
    *,
    patient: Patient,
    file: UploadFile,
    appointment_id: int | None,
    diagnostic_test_id: int | None,
) -> MedicalReport:
    upload_dir = _upload_dir()
    upload_dir.mkdir(parents=True, exist_ok=True)
    safe_name = Path(file.filename or "report.txt").name
    report = MedicalReport(
        patient_id=patient.id,
        appointment_id=appointment_id,
        diagnostic_test_id=diagnostic_test_id,
        file_path="pending",
    )
    db.add(report)
    db.commit()
    db.refresh(report)

    target = upload_dir / f"{report.id}_{safe_name}"
    target.write_bytes(await file.read())
    report.file_path = str(target)
    if diagnostic_test_id is not None:
        diagnostic_test = db.get(DiagnosticTest, diagnostic_test_id)
        if diagnostic_test and diagnostic_test.patient_id == patient.id:
            diagnostic_test.status = TestStatus.COMPLETED.value
            db.add(diagnostic_test)
    db.add(report)
    db.commit()
    db.refresh(report)
    return report


async def analyze_report(db: Session, *, report: MedicalReport) -> MedicalReport:
    report_text = _read_report_text(Path(report.file_path))
    analysis = await report_analysis_agent.analyze(
        report_text=report_text,
        file_name=Path(report.file_path).name,
        appointment_id=report.appointment_id,
    )
    report.doctor_summary = analysis["doctor_summary"]
    report.patient_summary = analysis["patient_summary"]
    db.add(report)
    db.commit()
    db.refresh(report)
    return report


def build_clinical_summary(db: Session, *, patient: Patient, report: MedicalReport) -> dict:
    appointment = db.get(Appointment, report.appointment_id) if report.appointment_id else None
    return clinical_summary_agent.generate(
        patient=patient,
        appointment=appointment,
        report_summary=report.doctor_summary,
    )


def _read_report_text(path: Path) -> str:
    try:
        return path.read_text(encoding="utf-8")[:12000]
    except FileNotFoundError:
        return "Report file could not be found on the server."
    except UnicodeDecodeError:
        return (
            f"Binary report uploaded: {path.name}. Text extraction is not available for this file type, "
            "so the uploaded document should be reviewed directly."
        )
