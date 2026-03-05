"""Usage and cost logging."""
from sqlalchemy import Column, Integer, String, DateTime, Float, ForeignKey, func
from app.database import Base


class UsageLog(Base):
    __tablename__ = "usage_logs"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True, index=True)
    report_id = Column(Integer, ForeignKey("reports.id", ondelete="SET NULL"), nullable=True)
    action = Column(String(64), nullable=False)  # jd_extract, resume_extract, score_explain, etc.
    tokens_used = Column(Integer, nullable=True)
    cost_estimate = Column(Float, nullable=True)
    duration_ms = Column(Integer, nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
