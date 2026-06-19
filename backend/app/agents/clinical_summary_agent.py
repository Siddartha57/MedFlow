from app.models import Appointment, Patient


class ClinicalSummaryAgent:
    def generate(self, *, patient: Patient, appointment: Appointment | None, report_summary: str | None) -> dict:
        return {
            "patient_id": patient.patient_id,
            "appointment_id": appointment.id if appointment else None,
            "reason": appointment.reason if appointment else None,
            "triage_level": appointment.triage_level if appointment else None,
            "report_summary": report_summary,
            "doctor_ready_summary": "\n".join(
                part
                for part in [
                    f"Patient: {patient.patient_id}",
                    f"Reason: {appointment.reason}" if appointment and appointment.reason else None,
                    f"Report: {report_summary}" if report_summary else None,
                ]
                if part
            ),
        }


clinical_summary_agent = ClinicalSummaryAgent()

