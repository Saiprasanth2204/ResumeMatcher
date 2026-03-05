"""Generate report and get report by ID."""
import time
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_db
from app.dependencies import get_current_user
from app.models.user import User
from app.models.report import Report
from app.models.usage_log import UsageLog
from app.schemas.report import GenerateReportIn, ReportOut
from app.services.matching_pipeline import run_matching_pipeline
from app.services.subscription_service import can_generate_report, consume_report, get_or_create_subscription

router = APIRouter(prefix="/reports", tags=["reports"])


@router.get("/subscription")
async def get_subscription(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    sub = await get_or_create_subscription(db, current_user.id)
    return {
        "plan_type": sub.plan_type,
        "reports_used": sub.reports_used or 0,
        "reports_limit": sub.reports_limit,
    }


@router.post("/generate", response_model=ReportOut)
async def generate_report(
    body: GenerateReportIn,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    allowed, msg = await can_generate_report(db, current_user.id)
    if not allowed:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail=msg)

    jd = (body.job_description or "").strip()
    if len(jd) > 6000:
        jd = jd[:6000]
    if not jd:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Job description is required")

    resume_text = body.resume_text or ""
    if not resume_text:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Resume text is required. Upload a resume first or paste text.",
        )

    start = time.perf_counter()
    try:
        report_data, cost_estimate = await run_matching_pipeline(jd, resume_text)
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))

    duration_ms = int((time.perf_counter() - start) * 1000)

    report = Report(
        user_id=current_user.id,
        match_score=report_data["match_score"],
        token_cost_estimate=cost_estimate,
        report_data=report_data,
    )
    db.add(report)
    await db.flush()

    await consume_report(db, current_user.id)

    log = UsageLog(
        user_id=current_user.id,
        report_id=report.id,
        action="generate_report",
        tokens_used=report_data.get("total_tokens_used"),
        cost_estimate=cost_estimate,
        duration_ms=duration_ms,
    )
    db.add(log)

    return ReportOut(
        id=report.id,
        match_score=report.match_score,
        report_data=report_data,
        created_at=report.created_at.isoformat() if report.created_at else None,
    )


@router.get("/{report_id}", response_model=ReportOut)
async def get_report(
    report_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    result = await db.execute(
        select(Report).where(Report.id == report_id, Report.user_id == current_user.id)
    )
    report = result.scalar_one_or_none()
    if not report:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Report not found")
    return ReportOut(
        id=report.id,
        match_score=report.match_score,
        report_data=report.report_data,
        created_at=report.created_at.isoformat() if report.created_at else None,
    )
