# Database Design

## Core Entities

### patients

- `id`
- `patient_id`
- `email`
- `name`
- `phone`
- `date_of_birth`
- `created_at`
- `updated_at`

### doctors

- `id`
- `name`
- `email`
- `password_hash`
- `specialization`
- `experience_years`
- `license_number`
- `phone`
- `created_at`
- `updated_at`

### doctor_availability

- `id`
- `doctor_id`
- `start_time`
- `end_time`
- `is_booked`

### appointments

- `id`
- `patient_id`
- `doctor_id`
- `scheduled_at`
- `status`
- `reason`
- `triage_level`
- `created_at`

### patient_history

- `id`
- `patient_id`
- `past_diseases`
- `allergies`
- `medications`
- `surgeries`
- `family_history`
- `created_at`
- `updated_at`

### diagnostic_tests

- `id`
- `patient_id`
- `appointment_id`
- `test_name`
- `status`
- `ordered_by_doctor_id`
- `created_at`
- `updated_at`

### medical_reports

- `id`
- `patient_id`
- `appointment_id`
- `diagnostic_test_id`
- `file_path`
- `doctor_summary`
- `patient_summary`
- `created_at`

### prescriptions

- `id`
- `patient_id`
- `appointment_id`
- `doctor_id`
- `medications`
- `instructions`
- `pdf_path`
- `created_at`

### followups

- `id`
- `patient_id`
- `appointment_id`
- `status`
- `recovery_feedback`
- `medication_completed`
- `created_at`
- `updated_at`

### notifications

- `id`
- `recipient_email`
- `notification_type`
- `subject`
- `status`
- `error_message`
- `created_at`

### agent_logs

- `id`
- `patient_id`
- `appointment_id`
- `agent_name`
- `input_json`
- `output_json`
- `created_at`

### otp_verifications

- `id`
- `email`
- `otp_hash`
- `expires_at`
- `consumed_at`
- `created_at`

