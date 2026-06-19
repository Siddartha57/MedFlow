import json
import logging
from typing import Any

from openai import AsyncOpenAI
from openai import OpenAIError

from app.core.config import settings

logger = logging.getLogger(__name__)


class OpenAIService:
    """Central boundary for OpenAI calls used by agents.

    The deterministic fallback keeps local tests and demos usable when no API key is configured.
    """

    def __init__(self) -> None:
        self._client: AsyncOpenAI | None = None
        self._client_api_key: str | None = None
        if settings.openai_api_key:
            self._client = AsyncOpenAI(api_key=settings.openai_api_key)
            self._client_api_key = settings.openai_api_key

    def _get_client(self) -> AsyncOpenAI | None:
        if not settings.openai_api_key:
            self._client = None
            self._client_api_key = None
            return None
        if self._client is None or self._client_api_key != settings.openai_api_key:
            self._client = AsyncOpenAI(api_key=settings.openai_api_key)
            self._client_api_key = settings.openai_api_key
        return self._client

    async def structured_completion(self, *, prompt: str, schema: dict, payload: dict) -> dict:
        client = self._get_client()
        if not client:
            return self._fallback_structured_output(
                payload,
                schema=schema,
                reason="OpenAI API key is not configured.",
            )

        last_error = "The LLM response was unavailable."
        for model in self._model_candidates():
            try:
                response = await client.chat.completions.create(
                    model=model,
                    messages=[
                        {"role": "system", "content": prompt},
                        {"role": "user", "content": json.dumps(payload)},
                    ],
                    response_format={
                        "type": "json_schema",
                        "json_schema": {
                            "name": "medflow_structured_output",
                            "strict": True,
                            "schema": schema,
                        },
                    },
                )
                content = response.choices[0].message.content
                if not content:
                    last_error = f"The LLM returned an empty response for model {model}."
                    continue
                result = json.loads(content)
                return self._filter_to_schema(result, schema)
            except (OpenAIError, json.JSONDecodeError, IndexError, TypeError, ValueError) as exc:
                last_error = f"The LLM response could not be used for model {model}: {exc}"
                logger.warning(last_error)

        return self._fallback_structured_output(payload, schema=schema, reason=last_error)

    def _model_candidates(self) -> list[str]:
        candidates = [settings.openai_model, settings.openai_fallback_model]
        return list(dict.fromkeys(model for model in candidates if model))

    def _fallback_structured_output(
        self,
        payload: dict,
        *,
        schema: dict | None = None,
        reason: str = "The LLM response was unavailable.",
    ) -> dict:
        required = set((schema or {}).get("required", []))
        try:
            if {"intent", "patient_message"}.issubset(required):
                return self._filter_to_schema(self._fallback_manager(payload, reason), schema)

            if {"risk_level", "urgency", "recommended_specialist", "urgent_care_alert"}.issubset(required):
                return self._filter_to_schema(self._fallback_triage(payload, reason), schema)

            if "report_text" in payload:
                return self._filter_to_schema({
                "doctor_summary": "Report uploaded. AI analysis fallback generated because model output was unavailable.",
                "patient_summary": "Your report was received and will be reviewed by your doctor.",
                "key_findings": [],
                "red_flags": [],
                "source": "fallback",
                "fallback_reason": reason,
                }, schema)

            if "triage_result" in payload or "recommended_tests" in required:
                return self._filter_to_schema({
                    "recommended_tests": self._fallback_tests(str(payload.get("symptoms") or "")),
                    "rationale": "Rule-based fallback generated because model output was unavailable.",
                    "source": "fallback",
                    "fallback_reason": reason,
                }, schema)

            if "symptoms" in payload and "symptoms" in required:
                symptoms = str(payload.get("symptoms") or "").strip()
                return self._filter_to_schema({
                    "symptoms": [
                        {
                            "description": symptoms,
                            "body_part": "unspecified",
                            "severity": "unknown",
                            "duration": "unknown",
                            "type": "general",
                        }
                    ],
                    "follow_up_questions": [
                        "How long have you been experiencing these symptoms?",
                        "How severe is the discomfort on a scale of 1 to 10?",
                    ],
                    "summary": f"Patient reported: {symptoms}",
                    "source": "fallback",
                    "fallback_reason": reason,
                }, schema)

            if "recovery_feedback" in payload:
                feedback = str(payload.get("recovery_feedback") or "")
                escalate = any(term in feedback.lower() for term in ["worse", "severe", "emergency", "critical"])
                return self._filter_to_schema({
                    "assessment": f"Follow-up feedback reviewed: {feedback}",
                    "recommendation": (
                        "Symptoms may be worsening; schedule follow-up care promptly."
                        if escalate
                        else "Continue the current care plan and monitor symptoms."
                    ),
                    "escalate": escalate,
                    "follow_up_needed": bool(escalate or not payload.get("medication_completed")),
                    "source": "fallback",
                    "fallback_reason": reason,
                }, schema)

            if "agent_output" in payload:
                return self._filter_to_schema({
                    "approved": True,
                    "issues": [],
                    "revised_output": None,
                    "source": "fallback",
                    "fallback_reason": reason,
                }, schema)

            if "medication_details" in payload:
                medication_details = str(payload.get("medication_details", "")).strip()
                medications = [
                    {"raw_text": item.strip(), "parsed": False}
                    for item in medication_details.replace("\n", ";").split(";")
                    if item.strip()
                ]
                return self._filter_to_schema({
                    "appointment_id": payload.get("appointment_id"),
                    "generated_at": payload.get("generated_at"),
                    "medications": medications,
                    "instructions": payload.get("instructions"),
                    "warnings": [
                        "Verify dosage, duration, allergies, contraindications, and drug interactions before sharing."
                    ],
                    "follow_up": "Follow up as advised by the doctor.",
                    "model": settings.openai_model,
                    "source": "fallback",
                    "fallback_reason": reason,
                }, schema)

            return self._filter_to_schema(self._generic_fallback(schema, reason), schema)
        except Exception as exc:
            logger.exception("Fallback output generation failed: %s", exc)
            return {"source": "fallback", "fallback_reason": reason}

    def _fallback_manager(self, payload: dict, reason: str) -> dict:
        message = str(payload.get("latest_patient_message") or payload.get("message") or "")
        intent = self._infer_intent(message)
        return {
            "intent": intent,
            "symptoms": message if intent in {"symptom_intake", "triage"} else None,
            "preferred_specialization": self._fallback_specialist(message) if intent in {"symptom_intake", "triage"} else None,
            "selected_doctor_number": self._extract_number(message),
            "selected_slot_number": self._extract_number(message),
            "selected_slot_id": None,
            "patient_message": "I can help assess symptoms, recommend care steps, and guide booking.",
            "route": intent,
            "source": "fallback",
            "fallback_reason": reason,
        }

    def _fallback_triage(self, payload: dict, reason: str) -> dict:
        symptoms = str(payload.get("symptoms") or "")
        normalized = symptoms.lower()
        urgent = any(
            term in normalized
            for term in [
                "chest pain", "difficulty breathing", "shortness of breath", "stroke",
                "seizure", "unconscious", "severe bleeding", "suicidal",
            ]
        )
        specialist = self._fallback_specialist(symptoms)
        return {
            "risk_level": "high" if urgent else "moderate",
            "urgency": "emergency" if urgent else "routine",
            "recommended_specialist": specialist,
            "urgent_care_alert": urgent,
            "rationale": "Rule-based fallback generated because model output was unavailable.",
            "follow_up_questions": [] if urgent else ["How long have these symptoms been present?"],
            "patient_message": (
                "Emergency symptoms may be present. Please seek urgent care immediately."
                if urgent
                else "Please continue with intake and consider booking a doctor consultation."
            ),
            "message": (
                "Emergency symptoms detected. Seek urgent care immediately."
                if urgent
                else "Continue intake and book an available doctor slot."
            ),
            "source": "fallback",
            "fallback_reason": reason,
        }

    def _fallback_tests(self, symptoms: str) -> list[dict]:
        normalized = symptoms.lower()
        if any(term in normalized for term in ["chest", "heart", "breathing"]):
            return [
                {"test_name": "ECG", "rationale": "Relevant for chest or cardiac symptoms.", "urgency": "soon"},
                {"test_name": "Chest X-Ray", "rationale": "May help evaluate respiratory complaints.", "urgency": "soon"},
            ]
        if any(term in normalized for term in ["fever", "fatigue", "weakness"]):
            return [
                {"test_name": "Complete Blood Count", "rationale": "Common screening test for infection or anemia.", "urgency": "routine"}
            ]
        return []

    def _fallback_specialist(self, symptoms: str) -> str:
        normalized = symptoms.lower()
        mapping = {
            "cardiology": ["chest", "heart", "palpitation", "blood pressure"],
            "pulmonology": ["cough", "breathing", "asthma", "wheezing"],
            "neurology": ["headache", "seizure", "stroke", "numbness", "weakness", "dizziness"],
            "orthopedics": ["bone", "joint", "fracture", "back pain"],
            "dermatology": ["rash", "skin", "itching", "acne"],
        }
        for specialist, terms in mapping.items():
            if any(term in normalized for term in terms):
                return specialist
        return "general medicine"

    def _infer_intent(self, message: str) -> str:
        normalized = message.lower()
        if any(term in normalized for term in ["report", "blood test", "lab", "pdf", "upload"]):
            return "report_analysis"
        if any(term in normalized for term in ["medicine", "medication", "prescription", "tablet", "capsule", "drug"]):
            return "prescription"
        if any(term in normalized for term in ["follow up", "follow-up", "recovery", "feeling better", "feeling worse"]):
            return "followup"
        if any(term in normalized for term in ["book", "schedule", "appointment", "slot", "availability"]):
            return "scheduling"
        if any(term in normalized for term in ["which doctor", "specialist", "find doctor", "recommend doctor", "match"]):
            return "doctor_matching"
        if any(term in normalized for term in ["test", "x-ray", "mri", "ct scan", "ultrasound", "diagnostic"]):
            return "diagnostic"
        if any(term in normalized for term in ["history", "allergy", "allergies", "past disease", "surgery", "family"]):
            return "medical_history"
        if any(term in normalized for term in ["symptom", "pain", "fever", "cough", "breathing", "headache"]):
            return "triage"
        if any(term in normalized for term in ["describe", "explain", "what is", "feeling"]):
            return "symptom_collection"
        return "unknown"

    def _extract_number(self, message: str) -> int | None:
        import re

        match = re.search(r"\b(\d+)\b", message)
        return int(match.group(1)) if match else None

    def _filter_to_schema(self, result: dict, schema: dict | None) -> dict:
        if not schema:
            return result
        properties = schema.get("properties", {})
        filtered = {key: value for key, value in result.items() if key in properties}
        for key in schema.get("required", []):
            if key not in filtered:
                filtered[key] = self._default_for_property(properties.get(key, {}))
        return filtered

    def _generic_fallback(self, schema: dict | None, reason: str) -> dict:
        properties = (schema or {}).get("properties", {})
        result = {key: self._default_for_property(prop) for key, prop in properties.items()}
        if "source" in properties:
            result["source"] = "fallback"
        if "fallback_reason" in properties:
            result["fallback_reason"] = reason
        return result

    def _default_for_property(self, prop: dict[str, Any]) -> Any:
        prop_type = prop.get("type")
        if isinstance(prop_type, list):
            prop_type = next((item for item in prop_type if item != "null"), "null")
        if prop_type == "array":
            return []
        if prop_type == "object":
            return {}
        if prop_type == "boolean":
            return False
        if prop_type == "integer":
            return 0
        if prop_type == "number":
            return 0.0
        if prop_type == "null":
            return None
        return ""


openai_service = OpenAIService()
