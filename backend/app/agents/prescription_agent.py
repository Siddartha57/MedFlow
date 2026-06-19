from app.services.openai_service import openai_service


class PrescriptionAgent:
    async def generate(
        self,
        *,
        medication_details: str,
        instructions: str | None,
        appointment_id: int,
        generated_at: str,
    ) -> dict:
        prompt = (
            "Create a structured digital prescription from doctor-entered medication details. "
            "Return JSON with appointment_id, generated_at, medications, instructions, warnings, and follow_up."
        )
        schema = {
            "type": "object",
            "properties": {
                "appointment_id": {"type": "integer"},
                "generated_at": {"type": "string"},
                "medications": {
                    "type": "array",
                    "items": {
                        "type": "object",
                        "properties": {
                            "name": {"type": "string"},
                            "dosage": {"type": "string"},
                            "frequency": {"type": "string"},
                            "duration": {"type": "string"},
                            "notes": {"type": "string"},
                        },
                        "required": ["name", "dosage", "frequency", "duration", "notes"],
                        "additionalProperties": False,
                    },
                },
                "instructions": {"type": ["string", "null"]},
                "warnings": {"type": "array", "items": {"type": "string"}},
                "follow_up": {"type": ["string", "null"]},
            },
            "required": ["appointment_id", "generated_at", "medications", "instructions", "warnings", "follow_up"],
            "additionalProperties": False,
        }
        payload = {
            "appointment_id": appointment_id,
            "generated_at": generated_at,
            "medication_details": medication_details,
            "instructions": instructions,
        }
        return await openai_service.structured_completion(prompt=prompt, schema=schema, payload=payload)


prescription_agent = PrescriptionAgent()
