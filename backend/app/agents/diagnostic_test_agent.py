from app.services.openai_service import openai_service


class DiagnosticTestAgent:
    """Recommends diagnostic tests based on symptoms and triage assessment."""

    async def recommend(
        self,
        *,
        symptoms: str,
        triage_result: dict | None = None,
        appointment_id: int | None = None,
    ) -> dict:
        prompt = (
            "Based on the patient's symptoms and triage assessment, recommend appropriate diagnostic tests. "
            "Return a list of recommended tests with rationale. Do not diagnose — only recommend tests. "
            "Prioritize tests by urgency."
        )
        schema = {
            "type": "object",
            "properties": {
                "recommended_tests": {
                    "type": "array",
                    "items": {
                        "type": "object",
                        "properties": {
                            "test_name": {"type": "string"},
                            "rationale": {"type": "string"},
                            "urgency": {"type": "string"},
                        },
                        "required": ["test_name", "rationale", "urgency"],
                        "additionalProperties": False,
                    },
                },
                "rationale": {"type": "string"},
                "source": {"type": "string"},
            },
            "required": ["recommended_tests", "rationale", "source"],
            "additionalProperties": False,
        }
        return await openai_service.structured_completion(
            prompt=prompt,
            schema=schema,
            payload={
                "symptoms": symptoms,
                "triage_result": triage_result or {},
                "appointment_id": appointment_id,
            },
        )

    def recommend_sync(self, *, symptoms: str, triage_result: dict | None = None) -> dict:
        """Synchronous fallback for use within LangGraph nodes."""
        return {
            "recommended_tests": [],
            "rationale": "Diagnostic test recommendations require doctor consultation. "
            "Use POST /api/diagnostic-tests to order specific tests.",
            "source": "rule_based",
        }


diagnostic_test_agent = DiagnosticTestAgent()
