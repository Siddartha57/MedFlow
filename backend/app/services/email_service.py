import asyncio
from html import escape
import smtplib
from email.message import EmailMessage

from app.core.config import settings


class EmailService:
    """Email delivery boundary for OTPs and workflow notifications."""

    async def send_otp(self, *, recipient_email: str, otp: str) -> None:
        await self.send_email(
            recipient_email=recipient_email,
            subject="Your MedFlow OTP",
            body=f"Your OTP is {otp}. It expires in {settings.otp_expire_minutes} minutes.",
        )

    async def send_email(self, *, recipient_email: str, subject: str, body: str) -> None:
        if not settings.smtp_email or not settings.smtp_password:
            return None

        await asyncio.to_thread(
            self._send_sync,
            recipient_email=recipient_email,
            subject=subject,
            body=body,
        )

    def _send_sync(self, *, recipient_email: str, subject: str, body: str) -> None:
        message = EmailMessage()
        message["From"] = settings.smtp_email
        message["To"] = recipient_email
        message["Subject"] = subject
        message.set_content(body)
        message.add_alternative(self._render_html_email(subject=subject, body=body), subtype="html")

        with smtplib.SMTP_SSL("smtp.gmail.com", 465, timeout=15) as smtp:
            smtp.login(settings.smtp_email, settings.smtp_password)
            smtp.send_message(message)

    def _render_html_email(self, *, subject: str, body: str) -> str:
        content_html = self._body_to_html(body)
        safe_subject = escape(subject)
        return f"""\
<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>{safe_subject}</title>
  </head>
  <body style="margin:0; padding:0; background:#eef6f8; color:#19323c; font-family:Arial, Helvetica, sans-serif;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#eef6f8; padding:28px 12px;">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:640px; background:#ffffff; border:1px solid #d9e8ec; border-radius:16px; overflow:hidden;">
            <tr>
              <td style="background:#0f766e; padding:26px 30px;">
                <div style="font-size:13px; line-height:18px; color:#ccfbf1; font-weight:700; letter-spacing:0.08em; text-transform:uppercase;">MedFlow</div>
                <h1 style="margin:8px 0 0; color:#ffffff; font-size:24px; line-height:32px; font-weight:700;">{safe_subject}</h1>
              </td>
            </tr>
            <tr>
              <td style="padding:30px;">
                <div style="font-size:16px; line-height:25px; color:#213547;">
                  {content_html}
                </div>
                <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin-top:28px; background:#ecfeff; border:1px solid #bae6fd; border-radius:12px;">
                  <tr>
                    <td style="padding:16px 18px; color:#164e63; font-size:13px; line-height:20px;">
                      <strong style="color:#0f766e;">Medical disclaimer:</strong>
                      MedFlow emails may include AI-assisted administrative or care-navigation information. They are not a medical diagnosis or a substitute for professional medical advice. For emergencies or severe/worsening symptoms, seek urgent medical care immediately.
                    </td>
                  </tr>
                </table>
              </td>
            </tr>
            <tr>
              <td style="background:#f8fafc; border-top:1px solid #e2e8f0; padding:18px 30px; color:#64748b; font-size:12px; line-height:18px;">
                This message was sent by MedFlow. Please do not share OTPs or sensitive health information with anyone you do not trust.
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>
"""

    def _body_to_html(self, body: str) -> str:
        paragraphs = []
        for block in body.strip().split("\n\n"):
            lines = [line.strip() for line in block.splitlines() if line.strip()]
            if not lines:
                continue
            paragraphs.append("<p style=\"margin:0 0 16px;\">" + "<br>".join(escape(line) for line in lines) + "</p>")
        return "\n".join(paragraphs) or "<p style=\"margin:0 0 16px;\">Thank you for using MedFlow.</p>"


email_service = EmailService()
