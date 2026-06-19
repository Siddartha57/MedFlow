# API Specification Draft

## Auth

- `POST /api/auth/doctors/register`
- `POST /api/auth/doctors/login`
- `POST /api/auth/patients/request-otp`
- `POST /api/auth/patients/verify-otp`

## Patients

- `GET /api/patients/me`
- `PATCH /api/patients/me`
- `GET /api/patients/me/history`
- `PUT /api/patients/me/history`
- `GET /api/patients/me/notifications`

## Doctors

- `GET /api/doctors`
- `GET /api/doctors/me`
- `PATCH /api/doctors/me`
- `GET /api/doctors/me/queue`
- `POST /api/doctors/me/availability`
- `GET /api/doctors/{doctor_id}/availability`

## Availability

- `POST /api/doctors/me/availability`
- `GET /api/doctors/{doctor_id}/availability`
- `DELETE /api/doctors/me/availability/{slot_id}`

## Appointments

- `POST /api/appointments`
- `GET /api/appointments`
- `GET /api/appointments/{appointment_id}`
- `PATCH /api/appointments/{appointment_id}/status`

Patients create appointments by selecting an available doctor slot.

## Reports

- `POST /api/reports/upload`
- `GET /api/reports/{report_id}`
- `POST /api/reports/{report_id}/analyze`
- `GET /api/reports/{report_id}/clinical-summary`

## Prescriptions

- `POST /api/prescriptions`
- `GET /api/prescriptions/{prescription_id}`
- `GET /api/prescriptions/{prescription_id}/pdf`

Doctors submit medication details. The prescription agent returns structured digital prescription data.

## Follow-Ups

- `POST /api/followups`
- `GET /api/followups`
- `PATCH /api/followups/{followup_id}`

## Agent Workflow

- `POST /api/agents/consultation`
- `POST /api/agents/triage`
- `GET /api/agents/logs/{appointment_id}`

The consultation endpoint runs the LangGraph supervisor workflow and records an agent log entry.
