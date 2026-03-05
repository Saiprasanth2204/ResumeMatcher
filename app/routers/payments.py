"""Razorpay: create payment, webhook."""
from fastapi import APIRouter, Depends, HTTPException, status, Request, Header
from pydantic import BaseModel
import hmac
import hashlib
import json

from app.config import get_settings
from app.dependencies import get_current_user
from app.models.user import User

router = APIRouter(prefix="/payments", tags=["payments"])
settings = get_settings()


class CreatePaymentIn(BaseModel):
    plan: str  # "monthly" | "single_report"
    amount_inr: int | None = None  # optional override


@router.post("/create-payment")
async def create_payment(
    body: CreatePaymentIn,
    current_user: User = Depends(get_current_user),
):
    try:
        import razorpay
    except ImportError:
        raise HTTPException(status_code=status.HTTP_501_NOT_IMPLEMENTED, detail="Razorpay not configured")
    if not settings.razorpay_key_id or not settings.razorpay_key_secret:
        raise HTTPException(status_code=status.HTTP_503_SERVICE_UNAVAILABLE, detail="Payments not configured")

    client = razorpay.Client(auth=(settings.razorpay_key_id, settings.razorpay_key_secret))
    amount = body.amount_inr
    if body.plan == "monthly":
        amount = amount or settings.paid_plan_price_inr
    elif body.plan == "single_report":
        amount = amount or settings.single_report_price_inr
    else:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid plan")

    # Amount in paise
    data = {
        "amount": amount * 100,
        "currency": "INR",
        "receipt": f"user_{current_user.id}_{body.plan}",
        "notes": {"user_id": str(current_user.id), "plan": body.plan},
    }
    order = client.order.create(data=data)
    return {
        "order_id": order["id"],
        "amount": amount,
        "currency": "INR",
        "key_id": settings.razorpay_key_id,
    }


@router.post("/razorpay-webhook")
async def razorpay_webhook(
    request: Request,
    x_razorpay_signature: str | None = Header(None),
):
    if not settings.razorpay_webhook_secret:
        raise HTTPException(status_code=status.HTTP_501_NOT_IMPLEMENTED, detail="Webhook not configured")

    body = await request.body()
    try:
        expected = hmac.new(
            settings.razorpay_webhook_secret.encode(),
            body,
            hashlib.sha256,
        ).hexdigest()
        if not hmac.compare_digest(expected, x_razorpay_signature or ""):
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid signature")
    except Exception:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Webhook verification failed")

    payload = json.loads(body)
    event = payload.get("event")
    # Handle payment.captured: update subscription (create/update paid or add single report)
    if event == "payment.captured":
        # In full implementation: parse payload.entity, get order_id, fetch order notes (user_id, plan), update DB
        pass
    return {"status": "ok"}
