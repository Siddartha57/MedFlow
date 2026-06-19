from app.core.config import settings
from app.services.email_service import EmailService


class FakeSmtp:
    sent_message = None

    def __init__(self, host: str, port: int, timeout: int) -> None:
        self.host = host
        self.port = port
        self.timeout = timeout

    def __enter__(self):
        return self

    def __exit__(self, exc_type, exc, traceback) -> None:
        return None

    def login(self, email: str, password: str) -> None:
        self.email = email
        self.password = password

    def send_message(self, message) -> None:
        FakeSmtp.sent_message = message


def test_email_service_sends_html_alternative(monkeypatch) -> None:
    settings.smtp_email = "sender@example.com"
    settings.smtp_password = "secret"
    monkeypatch.setattr("app.services.email_service.smtplib.SMTP_SSL", FakeSmtp)

    EmailService()._send_sync(
        recipient_email="patient@example.com",
        subject="MedFlow appointment confirmed",
        body="Hello there,\n\nYour appointment is confirmed.",
    )

    message = FakeSmtp.sent_message
    assert message is not None
    assert message.is_multipart()
    assert message.get_body(preferencelist=("plain",)).get_content().strip() == (
        "Hello there,\n\nYour appointment is confirmed."
    )

    html = message.get_body(preferencelist=("html",)).get_content()
    assert "MedFlow appointment confirmed" in html
    assert "background:#0f766e" in html
    assert "Medical disclaimer:" in html
