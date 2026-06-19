# Development Plan

## Phase 1: Requirements And Design

Deliverables:

- Functional requirements
- System architecture
- Database design
- API specification
- Agent flow

Status: Prepared in `docs/`.

## Phase 2: Backend Foundation

Build:

- FastAPI app initialization
- Configuration loading from `.env`
- SQLAlchemy database session setup
- Alembic migration setup
- Shared response and error patterns
- Test harness

## Phase 3: Authentication

Build:

- Doctor registration and login
- Patient email-based onboarding
- OTP generation, delivery, verification, and expiry
- JWT access token generation
- Role-aware dependencies

## Phase 4: Core Domain APIs

Build:

- Patients
- Doctors
- Doctor availability
- Appointments
- Medical history
- Diagnostic tests
- Medical reports
- Prescriptions
- Follow-ups
- Notifications
- Agent logs

Status:

- Authentication, patients, patient history, doctors, doctor queue, availability, appointments, diagnostic tests, report upload/analysis, clinical summary, prescriptions, prescription PDF generation, notifications, and follow-ups have starter backend implementations.
- Alembic migrations are configured with an initial schema migration.
- LangGraph supervisor routing is available through the consultation endpoint.

## Phase 5: Agent System

Build:

- Central OpenAI service
- Prompt storage
- Structured JSON response contracts
- LangGraph workflow state
- Manager agent routing
- Specialized agents
- Reflection pass for quality review

## Phase 6: Backend Testing

Required tests:

- Patient registration
- Doctor registration
- OTP verification
- Appointment booking
- Doctor matching
- Report upload
- Report analysis
- Prescription generation
- Follow-up tracking
- Manager agent routing

## Phase 7: Frontend

Only begin after backend APIs and tests are complete.

Build:

- Patient portal
- Doctor portal
- Symptom chat workflow
- Appointment booking
- Report upload
- Prescription viewer
- Follow-up tracking
- Doctor dashboard
- Patient queue
- Report viewer
- Prescription creator
- Availability management
