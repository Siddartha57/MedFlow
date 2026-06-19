class MissingInformationAgent:
    """Analyzes current consultation state and identifies what information is still needed."""

    REQUIRED_FOR_BOOKING = ["symptoms", "patient_id", "doctor_id", "slot_id"]
    REQUIRED_FOR_PRESCRIPTION = ["appointment_id", "medication_details"]
    REQUIRED_FOR_REPORT = ["appointment_id", "report_file"]
    REQUIRED_FOR_FOLLOWUP = ["appointment_id", "recovery_feedback"]

    def analyze(self, *, state: dict) -> dict:
        intent = state.get("intent", "unknown")
        message = state.get("message", "")
        missing = []
        recommendations = []

        if not state.get("patient_id"):
            missing.append("patient_id")
            recommendations.append("Patient authentication is required.")

        if not message.strip():
            missing.append("message")
            recommendations.append("Please describe your symptoms or request.")

        if intent == "triage" and not message.strip():
            missing.append("symptoms")
            recommendations.append("Provide a description of your symptoms.")

        if intent in ("report_analysis", "prescription", "diagnostic"):
            if not state.get("appointment_id"):
                missing.append("appointment_id")
                recommendations.append("An active appointment is required for this action.")

        if intent == "prescription":
            if not state.get("medication_details"):
                missing.append("medication_details")
                recommendations.append("Doctor must provide medication details.")

        if intent == "scheduling":
            if not state.get("doctor_id"):
                missing.append("preferred_doctor")
                recommendations.append("Select a doctor or specialization to proceed.")

        if intent == "unknown":
            missing.append("intent")
            recommendations.append(
                "Please share symptoms, report context, prescription request, or follow-up feedback."
            )

        return {
            "agent": "missing_information_agent",
            "status": "complete" if not missing else "needs_information",
            "data": {
                "current_intent": intent,
                "recommendations": recommendations,
            },
            "missing_fields": missing,
            "source": "rule_based",
        }


missing_information_agent = MissingInformationAgent()
