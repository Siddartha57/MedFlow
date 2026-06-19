from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models import Notification, NotificationStatus


def log_notification(
    db: Session,
    *,
    recipient_email: str,
    notification_type: str,
    subject: str,
    status: str = NotificationStatus.PENDING.value,
    error_message: str | None = None,
) -> Notification:
    notification = Notification(
        recipient_email=recipient_email,
        notification_type=notification_type,
        subject=subject,
        status=status,
        error_message=error_message,
    )
    db.add(notification)
    db.commit()
    db.refresh(notification)
    return notification


def list_notifications_for_email(db: Session, *, recipient_email: str) -> list[Notification]:
    statement = (
        select(Notification)
        .where(Notification.recipient_email == recipient_email)
        .order_by(Notification.created_at.desc())
    )
    return list(db.scalars(statement).all())

