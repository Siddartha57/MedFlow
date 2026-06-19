from app.services.openai_service import openai_service


class SymptomCollectionAgent:
    """Extracts structured symptom information from natural language patient input."""

    async def extract(self, *, symptoms: str) -> dict:
        prompt = (
            "Extract structured symptom details from the patient's natural language description. "
            "Identify body parts, severity (mild/moderate/severe), duration, and symptom type. "
            "Return JSON with extracted symptoms array and any follow-up questions needed."
        )
        schema = {
            "type": "object",
            "properties": {
                "symptoms": {
                    "type": "array",
                    "items": {
                        "type": "object",
                        "properties": {
                            "description": {"type": "string"},
                            "body_part": {"type": "string"},
                            "severity": {"type": "string"},
                            "duration": {"type": "string"},
                            "type": {"type": "string"},
                        },
                        "required": ["description", "body_part", "severity", "duration", "type"],
                        "additionalProperties": False,
                    },
                },
                "follow_up_questions": {
                    "type": "array",
                    "items": {"type": "string"},
                },
                "summary": {"type": "string"},
                "source": {"type": "string"},
            },
            "required": ["symptoms", "follow_up_questions", "summary", "source"],
            "additionalProperties": False,
        }
        return await openai_service.structured_completion(
            prompt=prompt,
            schema=schema,
            payload={"symptoms": symptoms},
        )

    def extract_sync(self, *, symptoms: str) -> dict:
        """Synchronous fallback for use within LangGraph nodes."""
        return {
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
                "On a scale of 1-10, how severe is your discomfort?",
                "Have you taken any medication for these symptoms?",
            ],
            "summary": f"Patient reported: {symptoms}",
            "source": "rule_based",
        }


symptom_collection_agent = SymptomCollectionAgent()
