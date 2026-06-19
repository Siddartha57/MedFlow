import json
from pathlib import Path

from reportlab.lib.pagesizes import letter
from reportlab.pdfgen import canvas

from app.core.config import settings
from app.models import Prescription


def _pdf_dir() -> Path:
    return Path(settings.generated_dir)


def generate_prescription_pdf(prescription: Prescription) -> str:
    pdf_dir = _pdf_dir()
    pdf_dir.mkdir(parents=True, exist_ok=True)
    path = pdf_dir / f"prescription_{prescription.id}.pdf"
    document = canvas.Canvas(str(path), pagesize=letter)
    width, height = letter
    y = height - 72

    document.setFont("Helvetica-Bold", 16)
    document.drawString(72, y, "MedFlow Digital Prescription")
    y -= 32

    document.setFont("Helvetica", 10)
    lines = [
        f"Prescription ID: {prescription.id}",
        f"Patient ID: {prescription.patient_id}",
        f"Doctor ID: {prescription.doctor_id}",
        f"Appointment ID: {prescription.appointment_id}",
        "",
        "Medication Details:",
    ]
    try:
        medication_payload = json.loads(prescription.medications)
        lines.extend(_format_medication_payload(medication_payload))
        if isinstance(medication_payload, dict) and medication_payload.get("source") == "fallback":
            lines.extend(
                [
                    "",
                    "AI Notice:",
                    medication_payload.get(
                        "fallback_reason",
                        "AI prescription generation was unavailable, so saved medication details are shown.",
                    ),
                ]
            )
    except json.JSONDecodeError:
        lines.append(prescription.medications)

    if prescription.instructions:
        lines.extend(["", "Instructions:", prescription.instructions])

    for line in lines:
        if y < 72:
            document.showPage()
            document.setFont("Helvetica", 10)
            y = height - 72
        document.drawString(72, y, line[:100])
        y -= 14

    document.save()
    return str(path)


def _format_medication_payload(payload: dict | list) -> list[str]:
    medications = payload.get("medications", []) if isinstance(payload, dict) else payload
    if not isinstance(medications, list):
        return [str(payload)]

    lines = []
    for index, medication in enumerate(medications, start=1):
        if isinstance(medication, str):
            lines.append(f"{index}. {medication}")
            continue
        if not isinstance(medication, dict):
            lines.append(f"{index}. {medication}")
            continue
        if medication.get("raw_text"):
            lines.append(f"{index}. {medication['raw_text']}")
            continue

        title = " ".join(str(medication.get(key) or "").strip() for key in ["name", "dosage"]).strip()
        detail = ", ".join(
            part
            for part in [
                str(medication.get("frequency") or "").strip(),
                str(medication.get("duration") or "").strip(),
            ]
            if part
        )
        notes = str(medication.get("notes") or "").strip()
        line = " - ".join(part for part in [title, detail, notes] if part)
        if line:
            lines.append(f"{index}. {line}")
    return lines or ["No medication details available."]
