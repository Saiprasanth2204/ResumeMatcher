"""Resume upload and report schemas."""
from pydantic import BaseModel
from typing import Any


class GenerateReportIn(BaseModel):
    job_description: str
    resume_text: str | None = None  # if from previous upload session, optional


class ReportSectionScore(BaseModel):
    score: float
    explanation: str


class ReportSectionMissing(BaseModel):
    skills: list[str]
    high_priority: list[str] | None = None


class ReportSectionPartial(BaseModel):
    skills: list[str]


class ReportSectionBullet(BaseModel):
    original: str
    improved: str
    reason_for_change: str


class ReportSectionSummary(BaseModel):
    summary: str


class ReportOut(BaseModel):
    id: int
    match_score: float
    report_data: dict[str, Any] | None = None
    created_at: str | None = None
