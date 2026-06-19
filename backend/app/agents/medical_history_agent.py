from app.models import Patient


class MedicalHistoryAgent:
    """Structures patient medical history data for clinical workflow context."""

    def compile(self, *, patient: Patient) -> dict:
        history = patient.history
        if not history:
            return {
                "agent": "medical_history_agent",
                "status": "incomplete",
                "data": {
                    "message": "No medical history on file. Patient should complete their history.",
                },
                "missing_fields": ["past_diseases", "allergies", "medications", "surgeries", "family_history"],
                "source": "rule_based",
            }

        provided = []
        missing = []
        for field in ["past_diseases", "allergies", "medications", "surgeries", "family_history"]:
            value = getattr(history, field, None)
            if value:
                provided.append(field)
            else:
                missing.append(field)

        summary_parts = []
        if history.past_diseases:
            summary_parts.append(f"Past diseases: {history.past_diseases}")
        if history.allergies:
            summary_parts.append(f"Allergies: {history.allergies}")
        if history.medications:
            summary_parts.append(f"Current medications: {history.medications}")
        if history.surgeries:
            summary_parts.append(f"Surgeries: {history.surgeries}")
        if history.family_history:
            summary_parts.append(f"Family history: {history.family_history}")

        return {
            "agent": "medical_history_agent",
            "status": "complete" if not missing else "partial",
            "data": {
                "patient_id": patient.patient_id,
                "summary": "; ".join(summary_parts) if summary_parts else "No details provided.",
                "provided_fields": provided,
            },
            "missing_fields": missing,
            "source": "rule_based",
        }


medical_history_agent = MedicalHistoryAgent()
