from datetime import datetime, timedelta, timezone

from app.services.otp_service import create_otp_record


def _verify_agent_patient(client, db_session) -> dict:
    _, otp = create_otp_record(db_session, email="agent.patient@example.com", otp="222333")
    response = client.post(
        "/api/auth/patients/verify-otp",
        json={"email": "agent.patient@example.com", "otp": otp},
    )
    assert response.status_code == 200
    return response.json()


def _register_agent_doctor(client) -> dict:
    response = client.post(
        "/api/auth/doctors/register",
        json={
            "name": "Dr. Agent Test",
            "email": "agent.doctor@example.com",
            "password": "strong-password",
            "specialization": "General Medicine",
            "experience_years": 5,
            "license_number": "AGT-12345",
            "phone": "+919999999990",
        },
    )
    assert response.status_code == 201
    return response.json()


def test_consultation_supervisor_routes_emergency_triage(client, db_session) -> None:
    patient_auth = _verify_agent_patient(client, db_session)

    response = client.post(
        "/api/agents/consultation",
        headers={"Authorization": f"Bearer {patient_auth['token']['access_token']}"},
        json={"message": "I have chest pain and difficulty breathing"},
    )

    assert response.status_code == 200
    body = response.json()
    assert body["route"] == "triage"
    assert body["result"]["agent"] == "triage_agent"
    assert body["result"]["data"]["urgent_care_alert"] is True
    assert body["agent_log_id"]


def test_consultation_supervisor_routes_prescription_intent(client, db_session) -> None:
    patient_auth = _verify_agent_patient(client, db_session)

    response = client.post(
        "/api/agents/consultation",
        headers={"Authorization": f"Bearer {patient_auth['token']['access_token']}"},
        json={"message": "I need prescription medication details"},
    )

    assert response.status_code == 200
    body = response.json()
    assert body["route"] == "prescription"
    assert body["result"]["agent"] == "prescription_agent"
    assert "appointment_id" in body["missing_fields"]


def test_consultation_supervisor_routes_symptom_collection(client, db_session) -> None:
    patient_auth = _verify_agent_patient(client, db_session)

    response = client.post(
        "/api/agents/consultation",
        headers={"Authorization": f"Bearer {patient_auth['token']['access_token']}"},
        json={"message": "I want to describe what I am feeling today"},
    )

    assert response.status_code == 200
    body = response.json()
    assert body["route"] == "symptom_collection"
    assert body["result"]["agent"] == "symptom_collection_agent"


def test_consultation_supervisor_routes_doctor_matching(client, db_session) -> None:
    patient_auth = _verify_agent_patient(client, db_session)

    response = client.post(
        "/api/agents/consultation",
        headers={"Authorization": f"Bearer {patient_auth['token']['access_token']}"},
        json={"message": "Which doctor should I see? Find doctor for me"},
    )

    assert response.status_code == 200
    body = response.json()
    assert body["route"] == "doctor_matching"
    assert body["result"]["agent"] == "doctor_matching_agent"


def test_consultation_supervisor_routes_scheduling(client, db_session) -> None:
    patient_auth = _verify_agent_patient(client, db_session)

    response = client.post(
        "/api/agents/consultation",
        headers={"Authorization": f"Bearer {patient_auth['token']['access_token']}"},
        json={"message": "I want to book an appointment and schedule a visit"},
    )

    assert response.status_code == 200
    body = response.json()
    assert body["route"] == "scheduling"
    assert body["result"]["agent"] == "scheduling_agent"


def test_consultation_supervisor_routes_diagnostic(client, db_session) -> None:
    patient_auth = _verify_agent_patient(client, db_session)

    response = client.post(
        "/api/agents/consultation",
        headers={"Authorization": f"Bearer {patient_auth['token']['access_token']}"},
        json={"message": "I need an MRI test or X-ray diagnostic"},
    )

    assert response.status_code == 200
    body = response.json()
    assert body["route"] == "diagnostic"
    assert body["result"]["agent"] == "diagnostic_test_agent"


def test_consultation_supervisor_routes_medical_history(client, db_session) -> None:
    patient_auth = _verify_agent_patient(client, db_session)

    response = client.post(
        "/api/agents/consultation",
        headers={"Authorization": f"Bearer {patient_auth['token']['access_token']}"},
        json={"message": "I need to update my allergy history and past disease records"},
    )

    assert response.status_code == 200
    body = response.json()
    assert body["route"] == "medical_history"
    assert body["result"]["agent"] == "medical_history_agent"


def test_consultation_supervisor_routes_followup(client, db_session) -> None:
    patient_auth = _verify_agent_patient(client, db_session)

    response = client.post(
        "/api/agents/consultation",
        headers={"Authorization": f"Bearer {patient_auth['token']['access_token']}"},
        json={"message": "I am feeling better after recovery, follow up on my treatment"},
    )

    assert response.status_code == 200
    body = response.json()
    assert body["route"] == "followup"
    assert body["result"]["agent"] == "followup_agent"


def test_agent_logs_endpoint(client, db_session) -> None:
    doctor_auth = _register_agent_doctor(client)
    patient_auth = _verify_agent_patient(client, db_session)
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
        json={"slot_id": slot["id"], "reason": "Test for agent logs"},
    )
    appointment = appointment_response.json()

    client.post(
        "/api/agents/consultation",
        headers={"Authorization": f"Bearer {patient_token}"},
        json={"message": "I have fever and headache", "appointment_id": appointment["id"]},
    )

    logs_response = client.get(
        f"/api/agents/logs/{appointment['id']}",
        headers={"Authorization": f"Bearer {patient_token}"},
    )
    assert logs_response.status_code == 200
    logs = logs_response.json()
    assert len(logs) >= 1
    assert logs[0]["appointment_id"] == appointment["id"]
