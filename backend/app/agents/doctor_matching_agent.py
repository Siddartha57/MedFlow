from app.services.openai_service import openai_service


SYMPTOM_SPECIALIZATION_MAP = {
    "cardiology": {"chest", "heart", "palpitation", "blood pressure", "hypertension", "cardiac"},
    "pulmonology": {"cough", "breathing", "asthma", "wheezing", "lung", "respiratory"},
    "neurology": {"headache", "seizure", "stroke", "numbness", "migraine", "dizziness", "weakness", "neurological"},
    "orthopedics": {"bone", "joint", "fracture", "back pain", "spine", "arthritis", "musculoskeletal"},
    "dermatology": {"rash", "skin", "itching", "acne", "eczema", "dermatitis", "allergy", "allergies", "hives"},
    "gastroenterology": {"stomach", "abdomen", "nausea", "vomiting", "diarrhea", "digestive", "gastric"},
    "ophthalmology": {"eye", "vision", "blurry", "eye pain"},
    "ent": {"ear", "nose", "throat", "sinus", "hearing", "tonsil"},
    "psychiatry": {"anxiety", "depression", "stress", "insomnia", "mental", "panic"},
    "endocrinology": {"diabetes", "thyroid", "hormonal", "insulin"},
    "general medicine": set(),
}


class DoctorMatchingAgent:
    """Recommends doctor specializations based on symptoms and triage results."""

    async def match_async(self, *, symptoms: str, triage_result: dict | None = None) -> dict:
        prompt = (
            "Recommend the best doctor specialization for the patient's symptoms and triage context. "
            "Return the primary specialization, other possible specializations, urgency, and a short next-step message."
        )
        schema = {
            "type": "object",
            "properties": {
                "primary_specialization": {"type": "string"},
                "all_matching_specializations": {"type": "array", "items": {"type": "string"}},
                "urgency": {"type": "string", "enum": ["routine", "soon", "urgent", "emergency"]},
                "message": {"type": "string"},
                "source": {"type": "string"},
            },
            "required": ["primary_specialization", "all_matching_specializations", "urgency", "message", "source"],
            "additionalProperties": False,
        }
        result = await openai_service.structured_completion(
            prompt=prompt,
            schema=schema,
            payload={"symptoms": symptoms, "triage_result": triage_result or {}},
        )
        if result.get("primary_specialization"):
            all_matches = result.get("all_matching_specializations") or [result["primary_specialization"]]
            return {
                "agent": "doctor_matching_agent",
                "status": "complete",
                "data": {
                    "primary_specialization": result["primary_specialization"],
                    "all_matching_specializations": all_matches,
                    "urgency": result.get("urgency", "routine"),
                    "message": result.get("message") or f"Recommended specialization: {result['primary_specialization']}.",
                },
                "missing_fields": [],
                "source": result.get("source", "llm"),
            }
        return self.match(symptoms=symptoms, triage_result=triage_result)

    def match(self, *, symptoms: str, triage_result: dict | None = None) -> dict:
        normalized = symptoms.lower()

        if triage_result and triage_result.get("recommended_specialist"):
            primary = triage_result["recommended_specialist"]
        else:
            primary = self._detect_specialization(normalized)

        all_matches = self._find_all_matches(normalized)
        if primary not in all_matches:
            all_matches.insert(0, primary)

        urgency = "urgent" if triage_result and triage_result.get("urgent_care_alert") else "routine"

        return {
            "agent": "doctor_matching_agent",
            "status": "complete",
            "data": {
                "primary_specialization": primary,
                "all_matching_specializations": all_matches,
                "urgency": urgency,
                "message": f"Recommended specialization: {primary}. "
                f"Use GET /api/doctors?specialization={primary} to find available doctors.",
            },
            "missing_fields": [],
            "source": "rule_based",
        }

    def _detect_specialization(self, normalized_symptoms: str) -> str:
        for specialist, keywords in SYMPTOM_SPECIALIZATION_MAP.items():
            if keywords and any(keyword in normalized_symptoms for keyword in keywords):
                return specialist
        return "general medicine"

    def _find_all_matches(self, normalized_symptoms: str) -> list[str]:
        matches = []
        for specialist, keywords in SYMPTOM_SPECIALIZATION_MAP.items():
            if keywords and any(keyword in normalized_symptoms for keyword in keywords):
                matches.append(specialist)
        if not matches:
            matches.append("general medicine")
        return matches


doctor_matching_agent = DoctorMatchingAgent()
