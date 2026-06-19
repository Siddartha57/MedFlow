from app.services.openai_service import openai_service


class SchedulingAgent:
    """Guides appointment scheduling based on urgency and patient context."""

    async def recommend_async(
        self,
        *,
        urgency: str,
        specialization: str | None = None,
        appointment_id: int | None = None,
        message: str | None = None,
    ) -> dict:
        prompt = (
            "Guide a patient through appointment scheduling. Decide the priority, scheduling window, "
            "and clear next steps. Do not invent doctor IDs, slot IDs, or booking confirmations."
        )
        schema = {
            "type": "object",
            "properties": {
                "priority": {"type": "string"},
                "message": {"type": "string"},
                "scheduling_window": {"type": "string"},
                "steps": {"type": "array", "items": {"type": "string"}},
                "source": {"type": "string"},
            },
            "required": ["priority", "message", "scheduling_window", "steps", "source"],
            "additionalProperties": False,
        }
        result = await openai_service.structured_completion(
            prompt=prompt,
            schema=schema,
            payload={
                "urgency": urgency,
                "specialization": specialization,
                "appointment_id": appointment_id,
                "message": message,
            },
        )
        if result.get("message") and result.get("priority"):
            return {
                "agent": "scheduling_agent",
                "status": "already_scheduled" if appointment_id else ("urgent" if urgency == "emergency" else "ready"),
                "data": result,
                "missing_fields": [] if specialization or appointment_id or urgency == "emergency" else ["preferred_specialization"],
                "source": result.get("source", "llm"),
            }
        return self.recommend(urgency=urgency, specialization=specialization, appointment_id=appointment_id)

    def recommend(self, *, urgency: str, specialization: str | None = None, appointment_id: int | None = None) -> dict:
        if urgency == "emergency":
            return {
                "agent": "scheduling_agent",
                "status": "urgent",
                "data": {
                    "priority": "immediate",
                    "message": "Emergency detected. Seek urgent care immediately. "
                    "If needed, call local emergency services.",
                    "scheduling_window": "immediate",
                },
                "missing_fields": [],
                "source": "rule_based",
            }

        if appointment_id:
            return {
                "agent": "scheduling_agent",
                "status": "already_scheduled",
                "data": {
                    "priority": "existing",
                    "appointment_id": appointment_id,
                    "message": "An appointment is already associated with this consultation.",
                    "scheduling_window": "existing",
                },
                "missing_fields": [],
                "source": "rule_based",
            }

        spec_filter = f"?specialization={specialization}" if specialization else ""
        return {
            "agent": "scheduling_agent",
            "status": "ready",
            "data": {
                "priority": "routine",
                "message": f"Use GET /api/doctors{spec_filter} to find doctors, "
                "then GET /api/doctors/{{doctor_id}}/availability to view slots, "
                "then POST /api/appointments to book.",
                "scheduling_window": "within 7 days",
                "steps": [
                    f"1. Find doctors: GET /api/doctors{spec_filter}",
                    "2. Check availability: GET /api/doctors/{doctor_id}/availability",
                    "3. Book appointment: POST /api/appointments with slot_id and reason",
                ],
            },
            "missing_fields": [] if specialization else ["preferred_specialization"],
            "source": "rule_based",
        }


scheduling_agent = SchedulingAgent()
