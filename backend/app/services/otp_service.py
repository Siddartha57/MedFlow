import secrets
from datetime import datetime, timedelta, timezone

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.security import hash_password, verify_password
from app.models import OtpVerification


def _as_aware_utc(value: datetime) -> datetime:
    if value.tzinfo is None:
        return value.replace(tzinfo=timezone.utc)
    return value.astimezone(timezone.utc)


def generate_otp() -> str:
    return f"{secrets.randbelow(1_000_000):06d}"


def create_otp_record(db: Session, *, email: str, otp: str | None = None) -> tuple[OtpVerification, str]:
    plain_otp = otp or generate_otp()
    record = OtpVerification(
        email=email.lower(),
        otp_hash=hash_password(plain_otp),
        expires_at=datetime.now(timezone.utc) + timedelta(minutes=settings.otp_expire_minutes),
    )
    db.add(record)
    db.commit()
    db.refresh(record)
    return record, plain_otp


def consume_valid_otp(db: Session, *, email: str, otp: str) -> OtpVerification | None:
    statement = (
        select(OtpVerification)
        .where(OtpVerification.email == email.lower())
        .where(OtpVerification.consumed_at.is_(None))
        .order_by(OtpVerification.created_at.desc())
    )
    record = db.scalars(statement).first()
    now = datetime.now(timezone.utc)
    if not record or _as_aware_utc(record.expires_at) < now or not verify_password(otp, record.otp_hash):
        return None

    record.consumed_at = now
    db.add(record)
    db.commit()
    db.refresh(record)
    return record
