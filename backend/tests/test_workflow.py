from datetime import datetime, timedelta, timezone

from app.services.otp_service import create_otp_record


def _register_doctor(client) -> dict:
    response = client.post(
        "/api/auth/doctors/register",
        json={
            "name": "Dr. Workflow",
            "email": "workflow.doctor@example.com",
            "password": "strong-password",
            "specialization": "General Medicine",
            "experience_years": 8,
            "license_number": "WF-12345",
            "phone": "+919999999998",
        },
    )
    assert response.status_code == 201
    return response.json()


def _verify_patient(client, db_session) -> dict:
    _, otp = create_otp_record(db_session, email="workflow.patient@example.com", otp="654321")
    response = client.post(
        "/api/auth/patients/verify-otp",
        json={"email": "workflow.patient@example.com", "otp": otp},
    )
    assert response.status_code == 200
    return response.json()


def test_patient_books_available_slot_and_doctor_orders_test_and_prescription(client, db_session) -> None:
    doctor_auth = _register_doctor(client)
    patient_auth = _verify_patient(client, db_session)
    doctor_token = doctor_auth["token"]["access_token"]
    patient_token = patient_auth["token"]["access_token"]

    start_time = datetime.now(timezone.utc) + timedelta(days=1)
    slot_response = client.post(
        "/api/doctors/me/availability",
        headers={"Authorization": f"Bearer {doctor_token}"},
        json={
            "start_time": start_time.isoformat(),
            "end_time": (start_time + timedelta(minutes=30)).isoformat(),
        },
    )
    assert slot_response.status_code == 201
    slot = slot_response.json()

    available_response = client.get(f"/api/doctors/{doctor_auth['doctor']['id']}/availability")
    assert available_response.status_code == 200
    assert available_response.json()[0]["id"] == slot["id"]

    appointment_response = client.post(
        "/api/appointments",
        headers={"Authorization": f"Bearer {patient_token}"},
        json={"slot_id": slot["id"], "reason": "Fever and body pain for two days"},
    )
    assert appointment_response.status_code == 201
    appointment = appointment_response.json()
    assert appointment["status"] == "scheduled"
    assert appointment["doctor_id"] == doctor_auth["doctor"]["id"]

    unavailable_response = client.get(f"/api/doctors/{doctor_auth['doctor']['id']}/availability")
    assert unavailable_response.status_code == 200
    assert unavailable_response.json() == []

    test_response = client.post(
        "/api/diagnostic-tests",
        headers={"Authorization": f"Bearer {doctor_token}"},
        json={"appointment_id": appointment["id"], "test_name": "Complete Blood Count"},
    )
    assert test_response.status_code == 201
    diagnostic_test = test_response.json()
    assert diagnostic_test["ordered_by_doctor_id"] == doctor_auth["doctor"]["id"]

    patient_tests_response = client.get(
        "/api/diagnostic-tests",
        headers={"Authorization": f"Bearer {patient_token}"},
    )
    assert patient_tests_response.status_code == 200
    assert patient_tests_response.json()[0]["test_name"] == "Complete Blood Count"

    linked_report_response = client.post(
        "/api/reports/upload",
        headers={"Authorization": f"Bearer {patient_token}"},
        data={"appointment_id": str(appointment["id"]), "diagnostic_test_id": str(diagnostic_test["id"])},
        files={"file": ("cbc.txt", b"Hemoglobin 13.5 g/dL\nWBC 7200 cells/mcL", "text/plain")},
    )
    assert linked_report_response.status_code == 201
    linked_report = linked_report_response.json()

    doctor_report_response = client.get(
        f"/api/reports/{linked_report['id']}",
        headers={"Authorization": f"Bearer {doctor_token}"},
    )
    assert doctor_report_response.status_code == 200

    doctor_analysis_response = client.post(
        f"/api/reports/{linked_report['id']}/analyze",
        headers={"Authorization": f"Bearer {doctor_token}"},
    )
    assert doctor_analysis_response.status_code == 200
    assert doctor_analysis_response.json()["doctor_summary"]

    patient_forbidden_response = client.post(
        "/api/diagnostic-tests",
        headers={"Authorization": f"Bearer {patient_token}"},
        json={"appointment_id": appointment["id"], "test_name": "X-Ray"},
    )
    assert patient_forbidden_response.status_code == 403

    prescription_response = client.post(
        "/api/prescriptions",
        headers={"Authorization": f"Bearer {doctor_token}"},
        json={
            "appointment_id": appointment["id"],
            "medication_details": "Paracetamol 500mg twice daily for 3 days; ORS after meals",
            "instructions": "Return if fever persists beyond 48 hours.",
        },
    )
    assert prescription_response.status_code == 201
    prescription = prescription_response.json()
    assert "Paracetamol" in prescription["medications"]
    assert "Verify dosage" in prescription["medications"]

    pdf_response = client.get(
        f"/api/prescriptions/{prescription['id']}/pdf",
        headers={"Authorization": f"Bearer {doctor_token}"},
    )
    assert pdf_response.status_code == 200
    assert pdf_response.headers["content-type"] == "application/pdf"

    patient_pdf_response = client.get(
        f"/api/prescriptions/{prescription['id']}/pdf",
        headers={"Authorization": f"Bearer {patient_token}"},
    )
    assert patient_pdf_response.status_code == 200

    doctor_queue_response = client.get(
        "/api/doctors/me/queue",
        headers={"Authorization": f"Bearer {doctor_token}"},
    )
    assert doctor_queue_response.status_code == 200
    assert doctor_queue_response.json()[0]["id"] == appointment["id"]

    notifications_response = client.get(
        "/api/patients/me/notifications",
        headers={"Authorization": f"Bearer {patient_token}"},
    )
    assert notifications_response.status_code == 200
    notification_types = {item["notification_type"] for item in notifications_response.json()}
    assert {"appointment_confirmation", "prescription_ready"}.issubset(notification_types)


def test_patient_profile_history_and_followups(client, db_session) -> None:
    patient_auth = _verify_patient(client, db_session)
    patient_token = patient_auth["token"]["access_token"]

    profile_response = client.patch(
        "/api/patients/me",
        headers={"Authorization": f"Bearer {patient_token}"},
        json={"name": "Workflow Patient", "phone": "+919999999997", "date_of_birth": "1995-01-01"},
    )
    assert profile_response.status_code == 200
    assert profile_response.json()["name"] == "Workflow Patient"

    history_response = client.put(
        "/api/patients/me/history",
        headers={"Authorization": f"Bearer {patient_token}"},
        json={
            "past_diseases": "None",
            "allergies": "Penicillin",
            "medications": "Vitamin D",
            "surgeries": "None",
            "family_history": "Diabetes",
        },
    )
    assert history_response.status_code == 200
    assert history_response.json()["allergies"] == "Penicillin"

    followup_response = client.post(
        "/api/followups",
        headers={"Authorization": f"Bearer {patient_token}"},
        json={"recovery_feedback": "Feeling better", "medication_completed": False},
    )
    assert followup_response.status_code == 201
    followup = followup_response.json()

    update_response = client.patch(
        f"/api/followups/{followup['id']}",
        headers={"Authorization": f"Bearer {patient_token}"},
        json={"status": "completed", "medication_completed": True},
    )
    assert update_response.status_code == 200
    assert update_response.json()["status"] == "completed"

    list_response = client.get("/api/followups", headers={"Authorization": f"Bearer {patient_token}"})
    assert list_response.status_code == 200
    assert list_response.json()[0]["medication_completed"] is True


def test_patient_uploads_and_analyzes_report(client, db_session) -> None:
    patient_auth = _verify_patient(client, db_session)
    patient_token = patient_auth["token"]["access_token"]

    upload_response = client.post(
        "/api/reports/upload",
        headers={"Authorization": f"Bearer {patient_token}"},
        files={"file": ("cbc.txt", b"Hemoglobin 13.5 g/dL\nWBC 7200 cells/mcL", "text/plain")},
    )
    assert upload_response.status_code == 201
    report = upload_response.json()
    assert report["doctor_summary"] is None

    analyze_response = client.post(
        f"/api/reports/{report['id']}/analyze",
        headers={"Authorization": f"Bearer {patient_token}"},
    )
    assert analyze_response.status_code == 200
    analyzed = analyze_response.json()
    assert analyzed["doctor_summary"]
    assert analyzed["patient_summary"]

    summary_response = client.get(
        f"/api/reports/{report['id']}/clinical-summary",
        headers={"Authorization": f"Bearer {patient_token}"},
    )
    assert summary_response.status_code == 200
    assert summary_response.json()["doctor_ready_summary"]


def test_emergency_triage_alerts_urgent_care(client) -> None:
    response = client.post(
        "/api/agents/triage",
        json={"symptoms": "Patient has chest pain and difficulty breathing"},
    )

    assert response.status_code == 200
    body = response.json()
    assert body["urgent_care_alert"] is True
    assert body["urgency"] == "emergency"


def test_doctor_profile_get_and_update(client, db_session) -> None:
    doctor_auth = _register_doctor(client)
    doctor_token = doctor_auth["token"]["access_token"]

    profile_response = client.get(
        "/api/doctors/me",
        headers={"Authorization": f"Bearer {doctor_token}"},
    )
    assert profile_response.status_code == 200
    assert profile_response.json()["name"] == "Dr. Workflow"

    update_response = client.patch(
        "/api/doctors/me",
        headers={"Authorization": f"Bearer {doctor_token}"},
        json={"name": "Dr. Updated Workflow", "phone": "+910000000099"},
    )
    assert update_response.status_code == 200
    assert update_response.json()["name"] == "Dr. Updated Workflow"
    assert update_response.json()["phone"] == "+910000000099"


def test_delete_availability_slot(client, db_session) -> None:
    doctor_auth = _register_doctor(client)
    doctor_token = doctor_auth["token"]["access_token"]

    start_time = datetime.now(timezone.utc) + timedelta(days=2)
    slot_response = client.post(
        "/api/doctors/me/availability",
        headers={"Authorization": f"Bearer {doctor_token}"},
        json={
            "start_time": start_time.isoformat(),
            "end_time": (start_time + timedelta(minutes=30)).isoformat(),
        },
    )
    assert slot_response.status_code == 201
    slot = slot_response.json()

    delete_response = client.delete(
        f"/api/doctors/me/availability/{slot['id']}",
        headers={"Authorization": f"Bearer {doctor_token}"},
    )
    assert delete_response.status_code == 204

    available_response = client.get(f"/api/doctors/{doctor_auth['doctor']['id']}/availability")
    assert available_response.status_code == 200
    assert available_response.json() == []


def test_get_single_appointment(client, db_session) -> None:
    doctor_auth = _register_doctor(client)
    patient_auth = _verify_patient(client, db_session)
    doctor_token = doctor_auth["token"]["access_token"]
    patient_token = patient_auth["token"]["access_token"]

    start_time = datetime.now(timezone.utc) + timedelta(days=1)
    slot_response = client.post(
        "/api/doctors/me/availability",
        headers={"Authorization": f"Bearer {doctor_token}"},
        json={
            "start_time": start_time.isoformat(),
            "end_time": (start_time + timedelta(minutes=30)).isoformat(),
        },
    )
    slot = slot_response.json()

    appointment_response = client.post(
        "/api/appointments",
        headers={"Authorization": f"Bearer {patient_token}"},
        json={"slot_id": slot["id"], "reason": "Routine checkup"},
    )
    appointment = appointment_response.json()

    patient_get_response = client.get(
        f"/api/appointments/{appointment['id']}",
        headers={"Authorization": f"Bearer {patient_token}"},
    )
    assert patient_get_response.status_code == 200
    assert patient_get_response.json()["reason"] == "Routine checkup"

    doctor_get_response = client.get(
        f"/api/appointments/{appointment['id']}",
        headers={"Authorization": f"Bearer {doctor_token}"},
    )
    assert doctor_get_response.status_code == 200


def test_update_appointment_status(client, db_session) -> None:
    doctor_auth = _register_doctor(client)
    patient_auth = _verify_patient(client, db_session)
    doctor_token = doctor_auth["token"]["access_token"]
    patient_token = patient_auth["token"]["access_token"]

    start_time = datetime.now(timezone.utc) + timedelta(days=1)
    slot_response = client.post(
        "/api/doctors/me/availability",
        headers={"Authorization": f"Bearer {doctor_token}"},
        json={
            "start_time": start_time.isoformat(),
            "end_time": (start_time + timedelta(minutes=30)).isoformat(),
        },
    )
    slot = slot_response.json()

    appointment_response = client.post(
        "/api/appointments",
        headers={"Authorization": f"Bearer {patient_token}"},
        json={"slot_id": slot["id"], "reason": "General consultation"},
    )
    appointment = appointment_response.json()

    status_response = client.patch(
        f"/api/appointments/{appointment['id']}/status",
        headers={"Authorization": f"Bearer {doctor_token}"},
        json={"status": "completed"},
    )
    assert status_response.status_code == 200
    assert status_response.json()["status"] == "completed"

    invalid_status_response = client.patch(
        f"/api/appointments/{appointment['id']}/status",
        headers={"Authorization": f"Bearer {doctor_token}"},
        json={"status": "scheduled"},
    )
    assert invalid_status_response.status_code == 400
