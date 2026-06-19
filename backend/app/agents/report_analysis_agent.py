from app.services.openai_service import openai_service


class ReportAnalysisAgent:
    async def analyze(
        self,
        *,
        report_text: str,
        file_name: str,
        appointment_id: int | None,
    ) -> dict:
        prompt = (
            "Analyze an uploaded medical report for a healthcare workflow. "
            "Return a doctor-facing summary, patient-friendly summary, key findings, and red flags. "
            "Do not diagnose beyond the report contents. If emergency red flags appear, include them."
        )
        schema = {
            "type": "object",
            "properties": {
                "doctor_summary": {"type": "string"},
                "patient_summary": {"type": "string"},
                "key_findings": {"type": "array", "items": {"type": "string"}},
                "red_flags": {"type": "array", "items": {"type": "string"}},
                "source": {"type": "string"},
            },
            "required": ["doctor_summary", "patient_summary", "key_findings", "red_flags", "source"],
            "additionalProperties": False,
        }
        return await openai_service.structured_completion(
            prompt=prompt,
            schema=schema,
            payload={
                "report_text": report_text,
                "file_name": file_name,
                "appointment_id": appointment_id,
            },
        )


report_analysis_agent = ReportAnalysisAgent()

