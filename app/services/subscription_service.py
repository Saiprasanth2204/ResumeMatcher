"""Subscription and report usage checks."""
from datetime import datetime, timezone
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.config import get_settings
from app.models.subscription import Subscription
from app.models.user import User

settings = get_settings()


async def get_or_create_subscription(db: AsyncSession, user_id: int) -> Subscription:
    result = await db.execute(
        select(Subscription)
        .where(Subscription.user_id == user_id)
        .order_by(Subscription.created_at.desc())
        .limit(1)
    )
    sub = result.scalar_one_or_none()
    if sub:
        # If paid and expired, treat as free for now (no auto-renew in MVP)
        if sub.plan_type == "paid" and sub.expires_at and sub.expires_at < datetime.now(timezone.utc):
            sub.plan_type = "free"
            sub.reports_limit = settings.free_plan_reports
            sub.expires_at = None
        return sub
    sub = Subscription(
        user_id=user_id,
        plan_type="free",
        reports_limit=settings.free_plan_reports,
        reports_used=0,
        expires_at=None,
    )
    db.add(sub)
    await db.flush()
    return sub


async def can_generate_report(db: AsyncSession, user_id: int) -> tuple[bool, str]:
    """Returns (allowed, message)."""
    sub = await get_or_create_subscription(db, user_id)
    if sub.reports_used >= sub.reports_limit:
        return False, "Report limit reached. Upgrade or purchase a single report."
    return True, ""


async def consume_report(db: AsyncSession, user_id: int) -> None:
    sub = await get_or_create_subscription(db, user_id)
    sub.reports_used = (sub.reports_used or 0) + 1
