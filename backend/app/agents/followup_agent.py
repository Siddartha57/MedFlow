from app.services.openai_service import openai_service


class FollowUpAgent:
    """Analyzes patient recovery feedback and recommends follow-up actions."""

    async def assess(
        self,
        *,
        recovery_feedback: str,
        medication_completed: bool = False,
        appointment_id: int | None = None,
    ) -> dict:
        prompt = (
            "Analyze the patient's recovery feedback and medication compliance. "
            "Determine if the patient is recovering well, needs a follow-up appointment, "
            "or requires escalation to urgent care. Return structured assessment."
        )
        schema = {
            "type": "object",
            "properties": {
                "assessment": {"type": "string"},
                "recommendation": {"type": "string"},
                "escalate": {"type": "boolean"},
                "follow_up_needed": {"type": "boolean"},
                "source": {"type": "string"},
            },
            "required": ["assessment", "recommendation", "escalate", "follow_up_needed", "source"],
            "additionalProperties": False,
        }
        return await openai_service.structured_completion(
            prompt=prompt,
            schema=schema,
            payload={
                "recovery_feedback": recovery_feedback,
                "medication_completed": medication_completed,
                "appointment_id": appointment_id,
            },
        )

    def assess_sync(self, *, recovery_feedback: str, medication_completed: bool = False) -> dict:
        """Synchronous fallback for use within LangGraph nodes."""
        escalate = any(
            keyword in recovery_feedback.lower()
            for keyword in ["worse", "emergency", "severe", "unbearable", "not improving", "critical"]
        )
        return {
            "assessment": f"Recovery feedback recorded: {recovery_feedback}",
            "recommendation": (
                "Symptoms appear to be worsening. Consider scheduling a follow-up appointment."
                if escalate
                else "Continue current treatment. Submit follow-up feedback regularly."
            ),
            "escalate": escalate,
            "follow_up_needed": not medication_completed or escalate,
            "source": "rule_based",
        }


followup_agent = FollowUpAgent()
