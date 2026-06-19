from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.api.dependencies import CurrentIdentity, get_current_identity, get_current_patient
from app.agents.triage_agent import triage_agent
from app.database.database import get_db
from app.langgraph.workflow import consultation_workflow
from app.models import Patient
from app.schemas.domain import (
    AgentLogResponse,
    ConsultationRequest,
    ConsultationResponse,
    TriageRequest,
    TriageResponse,
)
from app.services import agent_log_service
from app.services.consultation_agent_service import consultation_agent_service


router = APIRouter(prefix="/agents", tags=["agents"])


@router.post("/triage", response_model=TriageResponse)
def triage(payload: TriageRequest) -> TriageResponse:
    return TriageResponse(**triage_agent.assess(symptoms=payload.symptoms))


@router.post("/consultation", response_model=ConsultationResponse)
async def consultation(
    payload: ConsultationRequest,
    patient: Patient = Depends(get_current_patient),
    db: Session = Depends(get_db),
) -> ConsultationResponse:
    session_id = payload.session_id or f"patient-{patient.id}"
    if payload.session_id:
        output = await consultation_agent_service.process(
            db,
            patient=patient,
            session_id=session_id,
            message=payload.message,
            appointment_id=payload.appointment_id,
        )
    else:
        output = await consultation_workflow.ainvoke(
            {
                "intent": payload.intent,
                "message": payload.message,
                "patient_id": patient.id,
                "appointment_id": payload.appointment_id,
            }
        )
    input_payload = {
        "message": payload.message,
        "intent": payload.intent,
        "patient_id": patient.id,
        "session_id": session_id,
        "appointment_id": payload.appointment_id,
    }
    result = output.get("result", {})
    log = agent_log_service.log_agent_run(
        db,
        agent_name=str(result.get("agent", "manager_agent")),
        input_payload=input_payload,
        output_payload=output,
        patient_id=patient.id,
        appointment_id=payload.appointment_id,
    )
    return ConsultationResponse(
        intent=str(output.get("intent", "unknown")),
        route=str(output.get("route", "unknown")),
        result=result,
        missing_fields=output.get("missing_fields", []),
        response=output.get("response"),
        active_agent=output.get("active_agent"),
        agent_log_id=log.id,
    )


@router.get("/logs/{appointment_id}", response_model=list[AgentLogResponse])
def get_agent_logs(
    appointment_id: int,
    identity: CurrentIdentity = Depends(get_current_identity),
    db: Session = Depends(get_db),
) -> list[AgentLogResponse]:
    return agent_log_service.list_logs_for_appointment(db, appointment_id=appointment_id)
