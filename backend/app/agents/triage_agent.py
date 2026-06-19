from app.services.openai_service import openai_service


EMERGENCY_KEYWORDS = {
    "chest pain",
    "difficulty breathing",
    "shortness of breath",
    "stroke",
    "seizure",
    "unconscious",
    "severe headache",
    "worst headache",
    "one-sided weakness",
    "weakness on one side",
    "facial droop",
    "slurred speech",
    "severe bleeding",
    "suicidal",
    "heart attack",
}


SPECIALIST_KEYWORDS = {
    "cardiology": {"chest", "heart", "palpitation", "blood pressure"},
    "pulmonology": {"cough", "breathing", "asthma", "wheezing"},
    "neurology": {"headache", "seizure", "stroke", "numbness", "weakness", "dizziness", "migraine"},
    "orthopedics": {"bone", "joint", "fracture", "back pain"},
    "dermatology": {"rash", "skin", "itching", "acne"},
}


class TriageAgent:
    async def assess_async(self, *, symptoms: str) -> dict:
        prompt = (
            "You are a healthcare triage agent. Classify symptoms for appointment guidance. "
            "Do not diagnose. Flag emergency red flags, recommend a suitable specialist, "
            "and give a short patient-facing next step."
        )
        schema = {
            "type": "object",
            "properties": {
                "risk_level": {"type": "string", "enum": ["low", "moderate", "high"]},
                "urgency": {"type": "string", "enum": ["routine", "soon", "urgent", "emergency"]},
                "recommended_specialist": {"type": "string"},
                "urgent_care_alert": {"type": "boolean"},
                "rationale": {"type": "string"},
                "follow_up_questions": {"type": "array", "items": {"type": "string"}},
                "patient_message": {"type": "string"},
                "message": {"type": "string"},
                "source": {"type": "string"},
            },
            "required": [
                "risk_level",
                "urgency",
                "recommended_specialist",
                "urgent_care_alert",
                "rationale",
                "follow_up_questions",
                "patient_message",
                "message",
                "source",
            ],
            "additionalProperties": False,
        }
        result = await openai_service.structured_completion(
            prompt=prompt,
            schema=schema,
            payload={"symptoms": symptoms},
        )
        if self._valid_llm_result(result):
            return result

        fallback = self.assess(symptoms=symptoms)
        return {
            **fallback,
            "rationale": "Rule-based triage fallback used because the model output was incomplete.",
            "follow_up_questions": [],
            "patient_message": fallback["message"],
            "source": "rule_based",
        }

    def assess(self, *, symptoms: str) -> dict:
        normalized = symptoms.lower()
        urgent_care_alert = any(keyword in normalized for keyword in EMERGENCY_KEYWORDS)
        specialist = self._recommend_specialist(normalized)

        if urgent_care_alert:
            return {
                "risk_level": "high",
                "urgency": "emergency",
                "recommended_specialist": specialist,
                "urgent_care_alert": True,
                "message": "Emergency symptoms detected. Seek urgent care immediately or contact local emergency services.",
            }

        return {
            "risk_level": "moderate",
            "urgency": "routine_consultation",
            "recommended_specialist": specialist,
            "urgent_care_alert": False,
            "message": "Continue intake and book an available doctor slot.",
        }

    def _recommend_specialist(self, normalized_symptoms: str) -> str:
        for specialist, keywords in SPECIALIST_KEYWORDS.items():
            if any(keyword in normalized_symptoms for keyword in keywords):
                return specialist
        return "general medicine"

    def _valid_llm_result(self, result: dict) -> bool:
        return (
            isinstance(result, dict)
            and result.get("risk_level") in {"low", "moderate", "high"}
            and result.get("urgency") in {"routine", "soon", "urgent", "emergency"}
            and bool(result.get("recommended_specialist"))
            and isinstance(result.get("urgent_care_alert"), bool)
        )


triage_agent = TriageAgent()
