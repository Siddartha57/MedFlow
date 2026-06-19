# Functional Requirements

## Patient Portal

- Patient can authenticate using email and OTP.
- New patient records are assigned stable IDs such as `PAT-2026-000001`.
- Patient can submit symptoms, duration, severity, and additional context.
- Patient can provide medical history, allergies, medications, surgeries, and family history.
- Patient can view appointments, upload reports, view prescriptions, and submit follow-up feedback.

## Doctor Portal

- Doctor can register with specialization, license number, phone number, and experience.
- Doctor can log in with email and password.
- Doctor can manage availability.
- Doctor can view patient summaries and reports.
- Doctor can request diagnostic tests.
- Doctor can create or approve prescriptions.

## AI Agent Requirements

- Manager agent detects intent, tracks state, and routes to specialized agents.
- All agents return structured JSON outputs.
- All OpenAI calls go through the centralized OpenAI service.
- Agent prompts are stored separately from code.
- LangGraph maintains workflow state.
- Reflection agent reviews important generated outputs before they are persisted or shown.
- Emergency symptoms trigger urgent-care guidance instead of continuing a normal booking workflow.

## Authentication Requirements

- Doctors authenticate with email and password.
- Patients authenticate with email and OTP.
- JWT tokens protect private routes.
- OTP records must include expiry and consumption state.

## Email Requirements

- OTP emails are sent through SMTP.
- Appointment confirmations are emailed.
- Prescription notifications are emailed.
- Notification attempts are logged.

## Report Analysis Requirements

- Patients can upload report files.
- Report analysis generates a doctor-facing summary and a patient-friendly explanation.
- Uploaded files are linked to patient and appointment context.

## Confirmed Workflow Decisions

- Patient chooses from available doctor slots.
- Only doctors can order diagnostic tests.
- Doctors can skip diagnostic tests and create prescriptions directly.
- Doctor enters medication details; the prescription agent converts them into structured digital prescription data.
- Frontend decisions will be handled after backend completion.

## Database Requirements

Required tables:

- `patients`
- `doctors`
- `appointments`
- `patient_history`
- `diagnostic_tests`
- `medical_reports`
- `prescriptions`
- `followups`
- `notifications`
- `agent_logs`
- `otp_verifications`
- `doctor_availability`
