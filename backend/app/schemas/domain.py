from datetime import datetime

from pydantic import BaseModel, Field


class PatientUpdateRequest(BaseModel):
    name: str | None = Field(default=None, min_length=2, max_length=120)
    phone: str | None = Field(default=None, min_length=7, max_length=30)
    date_of_birth: str | None = Field(default=None, max_length=20)


class PatientProfileResponse(BaseModel):
    id: int
    patient_id: str
    email: str
    name: str | None
    phone: str | None
    date_of_birth: str | None

    model_config = {"from_attributes": True}


class PatientHistoryUpsertRequest(BaseModel):
    past_diseases: str | None = Field(default=None, max_length=2000)
    allergies: str | None = Field(default=None, max_length=2000)
    medications: str | None = Field(default=None, max_length=2000)
    surgeries: str | None = Field(default=None, max_length=2000)
    family_history: str | None = Field(default=None, max_length=2000)


class PatientHistoryResponse(BaseModel):
    id: int
    patient_id: int
    past_diseases: str | None
    allergies: str | None
    medications: str | None
    surgeries: str | None
    family_history: str | None

    model_config = {"from_attributes": True}


class DoctorListItem(BaseModel):
    id: int
    name: str
    email: str
    specialization: str
    experience_years: int
    phone: str

    model_config = {"from_attributes": True}


class AvailabilityCreateRequest(BaseModel):
    start_time: datetime
    end_time: datetime


class AvailabilityResponse(BaseModel):
    id: int
    doctor_id: int
    start_time: datetime
    end_time: datetime
    is_booked: bool

    model_config = {"from_attributes": True}


class AppointmentCreateRequest(BaseModel):
    slot_id: int
    reason: str = Field(min_length=3, max_length=1000)


class AppointmentResponse(BaseModel):
    id: int
    patient_id: int
    patient_name: str | None = None
    doctor_id: int | None
    doctor_name: str | None = None
    doctor_specialization: str | None = None
    scheduled_at: datetime | None
    status: str
    reason: str | None
    triage_level: str | None

    model_config = {"from_attributes": True}


class DoctorQueueItem(BaseModel):
    id: int
    patient_id: int
    patient_name: str | None = None
    scheduled_at: datetime | None
    status: str
    reason: str | None
    triage_level: str | None

    model_config = {"from_attributes": True}


class DiagnosticTestCreateRequest(BaseModel):
    appointment_id: int
    test_name: str = Field(min_length=2, max_length=160)


class DiagnosticTestResponse(BaseModel):
    id: int
    patient_id: int
    patient_name: str | None = None
    appointment_id: int | None
    test_name: str
    status: str
    ordered_by_doctor_id: int | None
    ordered_by_doctor_name: str | None = None
    created_at: datetime | None = None

    model_config = {"from_attributes": True}


class PrescriptionCreateRequest(BaseModel):
    appointment_id: int
    medication_details: str = Field(min_length=3, max_length=4000)
    instructions: str | None = Field(default=None, max_length=2000)


class PrescriptionResponse(BaseModel):
    id: int
    patient_id: int
    patient_name: str | None = None
    appointment_id: int | None
    doctor_id: int
    doctor_name: str | None = None
    medications: str
    medication_items: list[str] = Field(default_factory=list)
    llm_status: str | None = None
    llm_message: str | None = None
    instructions: str | None
    pdf_path: str | None
    created_at: datetime | None = None

    model_config = {"from_attributes": True}


class ReportResponse(BaseModel):
    id: int
    patient_id: int
    patient_name: str | None = None
    patient_public_id: str | None = None
    appointment_id: int | None
    diagnostic_test_id: int | None
    diagnostic_test_name: str | None = None
    diagnostic_test_status: str | None = None
    file_path: str
    file_name: str | None = None
    file_url: str | None = None
    content_type: str | None = None
    doctor_summary: str | None
    patient_summary: str | None
    created_at: datetime | None = None

    model_config = {"from_attributes": True}


class ClinicalSummaryResponse(BaseModel):
    patient_id: str
    appointment_id: int | None
    reason: str | None
    triage_level: str | None
    report_summary: str | None
    doctor_ready_summary: str


class FollowUpCreateRequest(BaseModel):
    appointment_id: int | None = None
    recovery_feedback: str | None = Field(default=None, max_length=2000)
    medication_completed: bool = False


class FollowUpUpdateRequest(BaseModel):
    status: str | None = Field(default=None, max_length=40)
    recovery_feedback: str | None = Field(default=None, max_length=2000)
    medication_completed: bool | None = None


class FollowUpResponse(BaseModel):
    id: int
    patient_id: int
    patient_name: str | None = None
    appointment_id: int | None
    status: str
    recovery_feedback: str | None
    medication_completed: bool
    created_at: datetime | None = None

    model_config = {"from_attributes": True}


class NotificationResponse(BaseModel):
    id: int
    recipient_email: str
    notification_type: str
    subject: str
    status: str
    error_message: str | None
    created_at: datetime | None = None

    model_config = {"from_attributes": True}


class TriageRequest(BaseModel):
    symptoms: str = Field(min_length=2, max_length=2000)


class TriageResponse(BaseModel):
    risk_level: str
    urgency: str
    recommended_specialist: str
    urgent_care_alert: bool
    message: str


class ConsultationRequest(BaseModel):
    message: str = Field(min_length=1, max_length=4000)
    intent: str | None = None
    session_id: str | None = Field(default=None, max_length=120)
    appointment_id: int | None = None


class ConsultationResponse(BaseModel):
    intent: str
    route: str
    result: dict
    missing_fields: list[str]
    response: str | None = None
    active_agent: str | None = None
    agent_log_id: int | None = None


class DoctorUpdateRequest(BaseModel):
    name: str | None = Field(default=None, min_length=2, max_length=120)
    phone: str | None = Field(default=None, min_length=7, max_length=30)
    specialization: str | None = Field(default=None, min_length=2, max_length=120)


class DoctorProfileResponse(BaseModel):
    id: int
    name: str
    email: str
    specialization: str
    experience_years: int
    license_number: str
    phone: str

    model_config = {"from_attributes": True}


class AppointmentStatusUpdateRequest(BaseModel):
    status: str = Field(min_length=2, max_length=40)


class AppointmentDetailResponse(BaseModel):
    id: int
    patient_id: int
    patient_name: str | None = None
    doctor_id: int | None
    doctor_name: str | None = None
    doctor_specialization: str | None = None
    scheduled_at: datetime | None
    status: str
    reason: str | None
    triage_level: str | None
    patient: PatientProfileResponse | None = None
    patient_history: PatientHistoryResponse | None = None
    diagnostic_tests: list[DiagnosticTestResponse] = Field(default_factory=list)
    reports: list[ReportResponse] = Field(default_factory=list)

    model_config = {"from_attributes": True}


class AgentLogResponse(BaseModel):
    id: int
    patient_id: int | None
    appointment_id: int | None
    agent_name: str
    input_json: str
    output_json: str
    created_at: datetime

    model_config = {"from_attributes": True}
