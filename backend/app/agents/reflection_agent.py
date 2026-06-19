from app.services.openai_service import openai_service


class ReflectionAgent:
    """Reviews agent outputs for quality, safety, and completeness before they are persisted."""

    async def review(self, *, agent_name: str, agent_output: dict) -> dict:
        prompt = (
            "Review the output of a healthcare AI agent for quality, safety, and completeness. "
            "Check for: (1) medical safety — no dangerous recommendations, "
            "(2) completeness — all required fields are present, "
            "(3) clarity — output is understandable. "
            "If issues are found, flag them. Return whether the output is approved."
        )
        schema = {
            "type": "object",
            "properties": {
                "approved": {"type": "boolean"},
                "issues": {
                    "type": "array",
                    "items": {"type": "string"},
                },
                "revised_output": {
                    "type": ["object", "null"],
                },
                "source": {"type": "string"},
            },
            "required": ["approved", "issues", "revised_output", "source"],
            "additionalProperties": False,
        }
        return await openai_service.structured_completion(
            prompt=prompt,
            schema=schema,
            payload={
                "agent_name": agent_name,
                "agent_output": agent_output,
            },
        )

    def review_sync(self, *, agent_name: str, agent_output: dict) -> dict:
        """Synchronous fallback for use within LangGraph nodes."""
        issues = []

        if not agent_output:
            issues.append("Agent output is empty.")

        if not agent_output.get("status"):
            issues.append("Missing 'status' field in agent output.")

        if not agent_output.get("data"):
            issues.append("Missing 'data' field in agent output.")

        return {
            "approved": len(issues) == 0,
            "issues": issues,
            "revised_output": None,
            "source": "rule_based",
        }


reflection_agent = ReflectionAgent()
