from sqlalchemy.orm import Session

from app.models import Appointment, DiagnosticTest, TestStatus


def order_test(db: Session, *, appointment: Appointment, doctor_id: int, test_name: str) -> DiagnosticTest:
    diagnostic_test = DiagnosticTest(
        patient_id=appointment.patient_id,
        appointment_id=appointment.id,
        test_name=test_name,
        status=TestStatus.PENDING.value,
        ordered_by_doctor_id=doctor_id,
    )
    db.add(diagnostic_test)
    db.commit()
    db.refresh(diagnostic_test)
    return diagnostic_test

