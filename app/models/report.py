"""Generated report storage."""
from sqlalchemy import Column, Integer, String, DateTime, ForeignKey, Float, Text, JSON, func
from app.database import Base


class Report(Base):
    __tablename__ = "reports"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    match_score = Column(Float, nullable=False)
    token_cost_estimate = Column(Float, nullable=True)
    # Structured report data (JSON) for fast retrieval
    report_data = Column(JSON, nullable=True)  # full report sections
    created_at = Column(DateTime(timezone=True), server_default=func.now())
