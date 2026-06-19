from typing import Any, Literal, TypedDict

from langgraph.graph import END, StateGraph

from app.agents.doctor_matching_agent import doctor_matching_agent
from app.agents.followup_agent import followup_agent as followup_agent_impl
from app.agents.missing_information_agent import missing_information_agent
from app.agents.scheduling_agent import scheduling_agent
from app.agents.symptom_collection_agent import symptom_collection_agent
from app.agents.triage_agent import triage_agent
from app.agents.diagnostic_test_agent import diagnostic_test_agent
from app.agents.reflection_agent import reflection_agent
from app.services.openai_service import openai_service


WorkflowIntent = Literal[
    "triage",
    "symptom_collection",
    "medical_history",
    "doctor_matching",
    "scheduling",
    "diagnostic",
    "report_analysis",
    "prescription",
    "followup",
    "unknown",
]


class ConsultationState(TypedDict, total=False):
    intent: WorkflowIntent
    message: str
    patient_id: int | None
    appointment_id: int | None
    route: str
    result: dict[str, Any]
    missing_fields: list[str]
    response: str | None
    active_agent: str | None


MANAGER_SCHEMA = {
    "type": "object",
    "properties": {
        "intent": {
            "type": "string",
            "enum": [
                "triage",
                "symptom_collection",
                "medical_history",
                "doctor_matching",
                "scheduling",
                "diagnostic",
                "report_analysis",
                "prescription",
                "followup",
                "unknown",
            ],
        },
        "patient_message": {"type": "string"},
        "source": {"type": "string"},
    },
    "required": ["intent", "patient_message", "source"],
    "additionalProperties": False,
}


def detect_intent(message: str) -> WorkflowIntent:
    normalized = message.lower()
    if any(term in normalized for term in ["report", "blood test", "lab", "pdf", "upload"]):
        return "report_analysis"
    if any(term in normalized for term in ["medicine", "medication", "prescription", "tablet", "capsule", "drug"]):
        return "prescription"
    if any(term in normalized for term in ["follow up", "follow-up", "recovery", "feeling better", "feeling worse"]):
        return "followup"
    if any(term in normalized for term in ["book", "schedule", "appointment", "slot", "availability"]):
        return "scheduling"
    if any(term in normalized for term in ["which doctor", "specialist", "find doctor", "recommend doctor", "match"]):
        return "doctor_matching"
    if any(term in normalized for term in ["test", "x-ray", "mri", "ct scan", "ultrasound", "diagnostic"]):
        return "diagnostic"
    if any(term in normalized for term in ["history", "allergy", "allergies", "past disease", "surgery", "family"]):
        return "medical_history"
    if any(term in normalized for term in [
        "symptom", "pain", "fever", "cough", "breathing", "headache", "rash",
        "nausea", "dizzy", "fatigue", "swelling", "bleeding",
    ]):
        return "triage"
    if any(term in normalized for term in ["describe", "explain", "what is", "feeling"]):
        return "symptom_collection"
    return "unknown"


async def manager_node(state: ConsultationState) -> ConsultationState:
    if state.get("intent"):
        intent = state["intent"]
        message = "Routing to the requested agent."
    else:
        decision = await openai_service.structured_completion(
            prompt=(
                "You are the MedFlow supervisor. Choose the single best agent intent for the patient's message. "
                "Use triage for symptoms or possible emergency complaints, symptom_collection for vague symptom descriptions, "
                "doctor_matching for specialist recommendations, scheduling for booking, diagnostic for test requests, "
                "report_analysis for uploaded reports, prescription for medication or prescription questions, "
                "followup for recovery updates, and medical_history for history or allergy updates."
            ),
            schema=MANAGER_SCHEMA,
            payload={"message": state.get("message", "")},
        )
        intent = decision.get("intent") or detect_intent(state.get("message", ""))
        if intent not in MANAGER_SCHEMA["properties"]["intent"]["enum"]:
            intent = detect_intent(state.get("message", ""))
        message = decision.get("patient_message") or "I am routing your request to the right MedFlow agent."
    return {**state, "intent": intent, "route": intent, "response": message, "active_agent": "Manager Agent"}


async def triage_node(state: ConsultationState) -> ConsultationState:
    result = await triage_agent.assess_async(symptoms=state.get("message", ""))
    reviewed = await reflection_agent.review(
        agent_name="triage_agent",
        agent_output={"status": "complete", "data": result},
    )
    patient_message = result.get("patient_message") or result.get("message")
    return {
        **state,
        "result": {
            "agent": "triage_agent",
            "status": "complete",
            "data": {**result, "review": reviewed},
            "missing_fields": [],
            "next_recommended_agent": "doctor_matching_agent",
            "confidence": 0.85,
        },
        "missing_fields": [],
        "response": patient_message,
        "active_agent": "Triage Agent",
    }


async def symptom_collection_node(state: ConsultationState) -> ConsultationState:
    result = await symptom_collection_agent.extract(symptoms=state.get("message", ""))
    response = result.get("summary") or "I captured your symptoms. Please answer the follow-up questions if you can."
    return {
        **state,
        "result": {
            "agent": "symptom_collection_agent",
            "status": "complete",
            "data": result,
            "missing_fields": [],
            "next_recommended_agent": "triage_agent",
            "confidence": 0.8,
        },
        "missing_fields": [],
        "response": response,
        "active_agent": "Symptom Collection Agent",
    }


def medical_history_node(state: ConsultationState) -> ConsultationState:
    return {
        **state,
        "result": {
            "agent": "medical_history_agent",
            "status": "needs_action",
            "data": {
                "message": "Retrieve patient history using GET /api/patients/me/history "
                "or update it with PUT /api/patients/me/history.",
                "patient_id": state.get("patient_id"),
            },
            "missing_fields": [] if state.get("patient_id") else ["patient_id"],
            "next_recommended_agent": "triage_agent",
            "confidence": 0.75,
        },
        "missing_fields": [] if state.get("patient_id") else ["patient_id"],
        "response": "I can help update or retrieve medical history. Please use the patient history form or endpoint.",
        "active_agent": "Medical History Agent",
    }


async def doctor_matching_node(state: ConsultationState) -> ConsultationState:
    result = await doctor_matching_agent.match_async(symptoms=state.get("message", ""))
    data = result.get("data", {})
    return {
        **state,
        "result": {
            "agent": "doctor_matching_agent",
            "status": "complete",
            "data": data,
            "missing_fields": result.get("missing_fields", []),
            "next_recommended_agent": "scheduling_agent",
            "confidence": 0.8,
        },
        "missing_fields": result.get("missing_fields", []),
        "response": data.get("message"),
        "active_agent": "Doctor Matching Agent",
    }


async def scheduling_node(state: ConsultationState) -> ConsultationState:
    result = await scheduling_agent.recommend_async(
        urgency="routine",
        specialization=None,
        appointment_id=state.get("appointment_id"),
        message=state.get("message"),
    )
    data = result.get("data", {})
    return {
        **state,
        "result": {
            "agent": "scheduling_agent",
            "status": result.get("status", "ready"),
            "data": data,
            "missing_fields": result.get("missing_fields", []),
            "next_recommended_agent": None,
            "confidence": 0.8,
        },
        "missing_fields": result.get("missing_fields", []),
        "response": data.get("message"),
        "active_agent": "Scheduling Agent",
    }


async def diagnostic_node(state: ConsultationState) -> ConsultationState:
    missing = []
    if not state.get("appointment_id"):
        missing.append("appointment_id")
    result = await diagnostic_test_agent.recommend(
        symptoms=state.get("message", ""),
        appointment_id=state.get("appointment_id"),
    )
    recommendations = result.get("recommended_tests", [])
    return {
        **state,
        "result": {
            "agent": "diagnostic_test_agent",
            "status": "needs_action" if missing else "ready",
            "data": {
                "message": "Diagnostic tests must be ordered by a doctor. "
                "Use POST /api/diagnostic-tests with an appointment_id.",
                "recommendations": recommendations,
                "rationale": result.get("rationale"),
                "appointment_id": state.get("appointment_id"),
            },
            "missing_fields": missing,
            "next_recommended_agent": "diagnostic_test_agent",
            "confidence": 0.75,
        },
        "missing_fields": missing,
        "response": result.get("rationale") or "A doctor can order diagnostic tests after reviewing the consultation.",
        "active_agent": "Diagnostic Test Agent",
    }


def report_node(state: ConsultationState) -> ConsultationState:
    missing = []
    if not state.get("appointment_id"):
        missing.append("appointment_id")
    return {
        **state,
        "result": {
            "agent": "report_analysis_agent",
            "status": "needs_action" if missing else "ready",
            "data": {
                "message": "Upload a report file and call the report analysis endpoint.",
                "appointment_id": state.get("appointment_id"),
            },
            "missing_fields": missing,
            "next_recommended_agent": "report_analysis_agent",
            "confidence": 0.75,
        },
        "missing_fields": missing,
        "response": "Please upload the report file, then run report analysis so I can summarize it.",
        "active_agent": "Report Analysis Agent",
    }


def prescription_node(state: ConsultationState) -> ConsultationState:
    missing = []
    if not state.get("appointment_id"):
        missing.append("appointment_id")
    return {
        **state,
        "result": {
            "agent": "prescription_agent",
            "status": "needs_doctor_input",
            "data": {
                "message": "Doctor medication details are required before generating the digital prescription.",
                "appointment_id": state.get("appointment_id"),
            },
            "missing_fields": missing,
            "next_recommended_agent": "prescription_agent",
            "confidence": 0.75,
        },
        "missing_fields": missing,
        "response": "Prescription generation requires doctor-entered medication details and an appointment.",
        "active_agent": "Prescription Agent",
    }


async def followup_node(state: ConsultationState) -> ConsultationState:
    message = state.get("message", "")
    assessment = await followup_agent_impl.assess(
        recovery_feedback=message,
        medication_completed=False,
        appointment_id=state.get("appointment_id"),
    )
    return {
        **state,
        "result": {
            "agent": "followup_agent",
            "status": "complete",
            "data": {
                "message": "Collect recovery feedback, medication completion, and follow-up status.",
                "assessment": assessment,
                "appointment_id": state.get("appointment_id"),
            },
            "missing_fields": [],
            "next_recommended_agent": "followup_agent" if assessment.get("follow_up_needed") else None,
            "confidence": 0.8,
        },
        "missing_fields": [],
        "response": assessment.get("recommendation") or assessment.get("assessment"),
        "active_agent": "Follow-Up Agent",
    }


def unknown_node(state: ConsultationState) -> ConsultationState:
    analysis = missing_information_agent.analyze(state=state)
    return {
        **state,
        "result": {
            "agent": "missing_information_agent",
            "status": "needs_clarification",
            "data": analysis.get("data", {}),
            "missing_fields": analysis.get("missing_fields", ["intent"]),
            "next_recommended_agent": "manager_agent",
            "confidence": 0.4,
        },
        "missing_fields": analysis.get("missing_fields", ["intent"]),
    }


def route_from_manager(state: ConsultationState) -> str:
    return state.get("route", "unknown")


def build_consultation_workflow():
    workflow = StateGraph(ConsultationState)
    workflow.add_node("manager", manager_node)
    workflow.add_node("triage", triage_node)
    workflow.add_node("symptom_collection", symptom_collection_node)
    workflow.add_node("medical_history", medical_history_node)
    workflow.add_node("doctor_matching", doctor_matching_node)
    workflow.add_node("scheduling", scheduling_node)
    workflow.add_node("diagnostic", diagnostic_node)
    workflow.add_node("report_analysis", report_node)
    workflow.add_node("prescription", prescription_node)
    workflow.add_node("followup", followup_node)
    workflow.add_node("unknown", unknown_node)
    workflow.set_entry_point("manager")
    workflow.add_conditional_edges(
        "manager",
        route_from_manager,
        {
            "triage": "triage",
            "symptom_collection": "symptom_collection",
            "medical_history": "medical_history",
            "doctor_matching": "doctor_matching",
            "scheduling": "scheduling",
            "diagnostic": "diagnostic",
            "report_analysis": "report_analysis",
            "prescription": "prescription",
            "followup": "followup",
            "unknown": "unknown",
        },
    )
    all_nodes = [
        "triage", "symptom_collection", "medical_history", "doctor_matching",
        "scheduling", "diagnostic", "report_analysis", "prescription",
        "followup", "unknown",
    ]
    for node in all_nodes:
        workflow.add_edge(node, END)
    return workflow.compile()


consultation_workflow = build_consultation_workflow()
