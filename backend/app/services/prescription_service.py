import json
from datetime import datetime, timezone

from sqlalchemy.orm import Session

from app.agents.prescription_agent import prescription_agent
from app.models import Appointment, Patient, Prescription
from app.services import notification_service
from app.services.pdf_service import generate_prescription_pdf


FALLBACK_MESSAGE = (
    "AI prescription generation was unavailable, so this view is showing the doctor's saved medication details."
)


async def create_prescription(
    db: Session,
    *,
    appointment: Appointment,
    doctor_id: int,
    medication_details: str,
    instructions: str | None,
) -> Prescription:
    generated_at = datetime.now(timezone.utc).isoformat()
    try:
        structured = await prescription_agent.generate(
            medication_details=medication_details,
            instructions=instructions,
            appointment_id=appointment.id,
            generated_at=generated_at,
        )
    except Exception as exc:
        structured = _fallback_prescription_payload(
            medication_details=medication_details,
            instructions=instructions,
            appointment_id=appointment.id,
            generated_at=generated_at,
            reason=f"The LLM response could not be used: {exc}",
        )

    if not _medication_items(structured, medication_details):
        structured = _fallback_prescription_payload(
            medication_details=medication_details,
            instructions=instructions,
            appointment_id=appointment.id,
            generated_at=generated_at,
            reason="The LLM returned no medication details.",
        )

    prescription = Prescription(
        patient_id=appointment.patient_id,
        appointment_id=appointment.id,
        doctor_id=doctor_id,
        medications=json.dumps(structured, indent=2),
        instructions=instructions,
    )
    db.add(prescription)
    db.commit()
    db.refresh(prescription)
    prescription.pdf_path = generate_prescription_pdf(prescription)
    db.add(prescription)
    db.commit()
    db.refresh(prescription)
    patient = db.get(Patient, appointment.patient_id)
    if patient:
        notification_service.log_notification(
            db,
            recipient_email=patient.email,
            notification_type="prescription_ready",
            subject="Your MedFlow prescription is ready",
            status="sent",
        )
    return prescription


def build_prescription_display(prescription: Prescription) -> dict:
    payload = _load_medication_payload(prescription.medications)
    items = _medication_items(payload, prescription.medications)
    llm_status, llm_message = _llm_status(payload)
    return {
        "id": prescription.id,
        "patient_id": prescription.patient_id,
        "patient_name": prescription.patient.name if prescription.patient else None,
        "appointment_id": prescription.appointment_id,
        "doctor_id": prescription.doctor_id,
        "doctor_name": prescription.doctor.name if prescription.doctor else None,
        "medications": prescription.medications,
        "medication_items": items,
        "llm_status": llm_status,
        "llm_message": llm_message,
        "instructions": prescription.instructions,
        "pdf_path": prescription.pdf_path,
        "created_at": prescription.created_at,
    }


def _load_medication_payload(medications: str) -> dict | list | str:
    try:
        return json.loads(medications)
    except (TypeError, json.JSONDecodeError):
        return medications


def _medication_items(payload: dict | list | str, raw_medications: str) -> list[str]:
    if isinstance(payload, dict):
        medications = payload.get("medications")
        if isinstance(medications, list):
            items = [_format_medication(item) for item in medications]
            return [item for item in items if item]
    if isinstance(payload, list):
        items = [_format_medication(item) for item in payload]
        return [item for item in items if item]
    return [item.strip() for item in str(raw_medications).replace("\n", ";").split(";") if item.strip()]


def _format_medication(item: object) -> str:
    if isinstance(item, str):
        return item.strip()
    if not isinstance(item, dict):
        return ""
    if item.get("raw_text"):
        return str(item["raw_text"]).strip()

    name = str(item.get("name") or "").strip()
    dosage = str(item.get("dosage") or "").strip()
    frequency = str(item.get("frequency") or item.get("timing") or "").strip()
    duration = str(item.get("duration") or "").strip()
    notes = str(item.get("notes") or "").strip()

    headline = " ".join(part for part in [name, dosage] if part)
    details = ", ".join(part for part in [frequency, duration] if part)
    if headline and details:
        headline = f"{headline} - {details}"
    return ". ".join(part for part in [headline, notes] if part)


def _llm_status(payload: dict | list | str) -> tuple[str, str | None]:
    if not isinstance(payload, dict):
        return "fallback", FALLBACK_MESSAGE
    source = str(payload.get("source") or "").lower()
    if source == "fallback":
        return "fallback", FALLBACK_MESSAGE
    if payload.get("fallback_reason"):
        return "fallback", str(payload["fallback_reason"])
    return "generated", None


def _fallback_prescription_payload(
    *,
    medication_details: str,
    instructions: str | None,
    appointment_id: int,
    generated_at: str,
    reason: str,
) -> dict:
    return {
        "appointment_id": appointment_id,
        "generated_at": generated_at,
        "medications": [
            {"raw_text": item.strip(), "parsed": False}
            for item in medication_details.replace("\n", ";").split(";")
            if item.strip()
        ],
        "instructions": instructions,
        "warnings": [
            "Verify dosage, duration, allergies, contraindications, and drug interactions before sharing."
        ],
        "follow_up": "Follow up as advised by the doctor.",
        "source": "fallback",
        "fallback_reason": reason,
    }
