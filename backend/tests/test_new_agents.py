"""Unit tests for new agent implementations."""

from app.agents.doctor_matching_agent import doctor_matching_agent
from app.agents.followup_agent import followup_agent
from app.agents.missing_information_agent import missing_information_agent
from app.agents.reflection_agent import reflection_agent
from app.agents.scheduling_agent import scheduling_agent
from app.agents.symptom_collection_agent import symptom_collection_agent
from app.agents.triage_agent import triage_agent
from app.agents.diagnostic_test_agent import diagnostic_test_agent


def test_symptom_collection_sync_extracts_data() -> None:
    result = symptom_collection_agent.extract_sync(symptoms="I have a bad headache and nausea for 2 days")
    assert result["symptoms"]
    assert len(result["symptoms"]) >= 1
    assert result["follow_up_questions"]
    assert result["source"] == "rule_based"


def test_doctor_matching_identifies_cardiology() -> None:
    result = doctor_matching_agent.match(symptoms="I have chest pain and heart palpitations")
    assert result["data"]["primary_specialization"] == "cardiology"
    assert "cardiology" in result["data"]["all_matching_specializations"]


def test_doctor_matching_identifies_neurology() -> None:
    result = doctor_matching_agent.match(symptoms="Severe headache and numbness in my arm")
    assert result["data"]["primary_specialization"] == "neurology"


def test_doctor_matching_defaults_to_general() -> None:
    result = doctor_matching_agent.match(symptoms="I feel tired all the time")
    assert result["data"]["primary_specialization"] == "general medicine"


def test_doctor_matching_with_triage_result() -> None:
    triage_result = {"recommended_specialist": "pulmonology", "urgent_care_alert": True}
    result = doctor_matching_agent.match(symptoms="breathing trouble", triage_result=triage_result)
    assert result["data"]["primary_specialization"] == "pulmonology"
    assert result["data"]["urgency"] == "urgent"


def test_scheduling_emergency() -> None:
    result = scheduling_agent.recommend(urgency="emergency")
    assert result["status"] == "urgent"
    assert result["data"]["priority"] == "immediate"


def test_scheduling_routine() -> None:
    result = scheduling_agent.recommend(urgency="routine", specialization="cardiology")
    assert result["status"] == "ready"
    assert result["data"]["priority"] == "routine"


def test_scheduling_with_existing_appointment() -> None:
    result = scheduling_agent.recommend(urgency="routine", appointment_id=42)
    assert result["status"] == "already_scheduled"
    assert result["data"]["appointment_id"] == 42


def test_missing_information_no_patient() -> None:
    result = missing_information_agent.analyze(state={"message": "hello", "intent": "triage"})
    assert "patient_id" in result["missing_fields"]


def test_missing_information_unknown_intent() -> None:
    result = missing_information_agent.analyze(state={"message": "xyz", "intent": "unknown", "patient_id": 1})
    assert "intent" in result["missing_fields"]


def test_missing_information_prescription_without_appointment() -> None:
    result = missing_information_agent.analyze(
        state={"message": "need medicine", "intent": "prescription", "patient_id": 1}
    )
    assert "appointment_id" in result["missing_fields"]


def test_followup_sync_normal_recovery() -> None:
    result = followup_agent.assess_sync(
        recovery_feedback="I am feeling better now",
        medication_completed=True,
    )
    assert result["escalate"] is False
    assert result["follow_up_needed"] is False


def test_followup_sync_worsening() -> None:
    result = followup_agent.assess_sync(
        recovery_feedback="Getting worse and severe pain",
        medication_completed=False,
    )
    assert result["escalate"] is True
    assert result["follow_up_needed"] is True


def test_diagnostic_sync_fallback() -> None:
    result = diagnostic_test_agent.recommend_sync(symptoms="headache and fever")
    assert result["source"] == "rule_based"
    assert "rationale" in result


def test_reflection_sync_approved() -> None:
    output = {"status": "complete", "data": {"message": "test"}, "agent": "test_agent"}
    result = reflection_agent.review_sync(agent_name="test_agent", agent_output=output)
    assert result["approved"] is True
    assert result["issues"] == []


def test_reflection_sync_rejects_empty() -> None:
    result = reflection_agent.review_sync(agent_name="test_agent", agent_output={})
    assert result["approved"] is False
    assert len(result["issues"]) > 0


def test_triage_emergency_detection() -> None:
    result = triage_agent.assess(symptoms="chest pain and difficulty breathing")
    assert result["urgent_care_alert"] is True
    assert result["risk_level"] == "high"


def test_triage_routine_detection() -> None:
    result = triage_agent.assess(symptoms="mild headache for a day")
    assert result["urgent_care_alert"] is False
    assert result["risk_level"] == "moderate"
    assert result["recommended_specialist"] == "neurology"
