import json

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models import AgentLog


def log_agent_run(
    db: Session,
    *,
    agent_name: str,
    input_payload: dict,
    output_payload: dict,
    patient_id: int | None = None,
    appointment_id: int | None = None,
) -> AgentLog:
    log = AgentLog(
        patient_id=patient_id,
        appointment_id=appointment_id,
        agent_name=agent_name,
        input_json=json.dumps(input_payload),
        output_json=json.dumps(output_payload),
    )
    db.add(log)
    db.commit()
    db.refresh(log)
    return log


def list_logs_for_appointment(db: Session, *, appointment_id: int) -> list[AgentLog]:
    statement = (
        select(AgentLog)
        .where(AgentLog.appointment_id == appointment_id)
        .order_by(AgentLog.created_at.desc())
    )
    return list(db.scalars(statement).all())
