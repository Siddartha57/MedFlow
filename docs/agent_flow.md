# Agent Flow

## Supervisor Pattern

The Manager Agent owns:

- Intent detection
- Workflow stage detection
- State validation
- Agent routing
- Response coordination
- Reflection checkpoints

Current implementation:

- `POST /api/agents/consultation` invokes the LangGraph supervisor.
- The supervisor detects intent and routes to triage, report analysis readiness, prescription readiness, follow-up readiness, or missing-information handling.
- Each supervisor run writes an `agent_logs` row.

## Consultation Flow

1. Patient enters symptoms.
2. Manager routes to Symptom Collection Agent.
3. Manager routes to Medical History Agent.
4. Manager routes to Missing Information Agent.
5. Manager routes to Triage Agent.
6. Manager routes to Doctor Matching Agent.
7. Manager routes to Scheduling Agent.
8. Confirmation email is sent.
9. Doctor reviews patient summary.
10. Doctor requests diagnostic tests.
11. Diagnostic Test Agent stores requested tests.
12. Patient uploads report.
13. Manager routes to Report Analysis Agent.
14. Clinical Summary Agent prepares doctor-ready summary.
15. Doctor creates prescription.
16. Prescription Agent generates prescription output and PDF.
17. Patient receives prescription email.
18. Follow-Up Agent tracks recovery.

## Agents

- Manager Agent
- Symptom Collection Agent
- Medical History Agent
- Missing Information Agent
- Triage Agent
- Doctor Matching Agent
- Scheduling Agent
- Diagnostic Test Agent
- Report Analysis Agent
- Clinical Summary Agent
- Prescription Agent
- Follow-Up Agent
- Reflection Agent

## Shared Agent Output Rules

Each agent should return:

```json
{
  "agent": "agent_name",
  "status": "complete",
  "data": {},
  "missing_fields": [],
  "next_recommended_agent": "agent_name_or_null",
  "confidence": 0.0
}
```

## Confirmed Behavior

- Emergency triage must alert urgent care.
- Diagnostic tests are ordered only by doctors.
- The prescription agent structures doctor-provided medication details.
- The OpenAI model is configurable through `OPENAI_MODEL`; default is `gpt-5.5`.
