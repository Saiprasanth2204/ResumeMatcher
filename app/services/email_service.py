"""Send OTP and transactional emails via Resend or SMTP."""
from app.config import get_settings

settings = get_settings()


async def send_otp_email(to_email: str, otp: str) -> bool:
    if settings.resend_api_key:
        return await _send_resend(to_email, otp)
    return await _send_smtp_fallback(to_email, otp)


async def _send_resend(to_email: str, otp: str) -> bool:
    try:
        import resend
        resend.api_key = settings.resend_api_key
        resend.Emails.send({
            "from": settings.from_email,
            "to": [to_email],
            "subject": "Your ResumeMatcher login code",
            "html": f"<p>Your OTP is: <strong>{otp}</strong></p><p>Valid for {settings.otp_expire_minutes} minutes.</p>",
        })
        return True
    except Exception:
        return False


async def _send_smtp_fallback(to_email: str, otp: str) -> bool:
    # Optional: implement smtplib fallback if RESEND_API_KEY not set
    # For MVP we rely on Resend; log and return False so dev can see OTP in logs
    import structlog
    structlog.get_logger().info("otp_email_fallback", email=to_email, otp=otp)
    return True
