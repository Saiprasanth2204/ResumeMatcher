"""Orchestrates: JD extract → Resume extract → Score → Explain → Weak bullets → Rewrite → Summary."""
import json
from typing import Any

import structlog

from app.core.scoring import compute_match_score
from app.services import llm_service
from app.services.llm_service import (
    extract_jd_structured,
    extract_resume_structured,
    score_explanation,
    weak_bullet_detection,
    rewrite_bullets,
    generate_summary,
)

logger = structlog.get_logger()

# Approximate cost per 1k tokens (USD) for logging
COST_PER_1K = {"gpt-4o-mini": 0.00015, "gpt-4o": 0.0025}


async def run_matching_pipeline(
    jd_text: str,
    resume_text: str,
) -> tuple[dict[str, Any], float]:
    """
    Returns (report_data dict, token_cost_estimate float).
    report_data has: match_score, explanation, missing_critical_skills, partial_match_skills,
    improved_bullets, tailored_summary.
    """
    jd_text = _clean_jd(jd_text)[:6000]
    resume_text = (resume_text or "").strip()[:15000]
    if not resume_text:
        raise ValueError("Resume text is required")

    total_tokens = 0
    report_data: dict[str, Any] = {}

    # Step 1 – Cheap: JD extraction
    jd_structured, t1, _ = await extract_jd_structured(jd_text)
    total_tokens += t1
    report_data["jd_structured"] = jd_structured

    # Step 2 – Cheap: Resume extraction
    resume_structured, t2, _ = await extract_resume_structured(resume_text)
    total_tokens += t2
    report_data["resume_structured"] = resume_structured

    # Step 3 – Deterministic score
    match_score = compute_match_score(jd_structured, resume_structured)
    report_data["match_score"] = match_score

    # Step 4 – Medium: Explanation + missing/partial skills
    explain_data, t4, _ = await score_explanation(jd_structured, resume_structured, match_score)
    total_tokens += t4
    report_data["explanation"] = explain_data.get("explanation") or ""
    report_data["missing_critical_skills"] = explain_data.get("missing_critical_skills") or []
    report_data["partial_match_skills"] = explain_data.get("partial_match_skills") or []
    report_data["high_priority_skills"] = explain_data.get("missing_critical_skills") or []

    # Step 5 – Cheap: Weak bullet detection
    bullets = resume_structured.get("bullet_points") or []
    bullet_str = "\n".join(bullets[:20])
    weak_data, t5, _ = await weak_bullet_detection(jd_text, bullet_str)
    total_tokens += t5
    weak_list = weak_data.get("weak_bullets") or []
    weak_list = weak_list[:5]

    # Step 6 – Premium: Rewrite up to 5 bullets
    improved_bullets = []
    if weak_list:
        weak_str = "\n".join(weak_list)
        rewrite_data, t6, _ = await rewrite_bullets(jd_text, weak_str)
        total_tokens += t6
        improved_bullets = rewrite_data.get("rewritten_bullets") or []
    report_data["improved_bullets"] = improved_bullets[:5]

    # Step 7 – Premium: Summary
    summary_text, t7, _ = await generate_summary(jd_text, resume_text)
    total_tokens += t7
    report_data["tailored_summary"] = summary_text

    # Cost estimate (rough)
    cost_estimate = (t1 + t2 + t4 + t5) * COST_PER_1K.get("gpt-4o-mini", 0.0002) / 1000
    cost_estimate += (t6 + t7) * COST_PER_1K.get("gpt-4o", 0.003) / 1000
    report_data["token_cost_estimate"] = cost_estimate
    report_data["total_tokens_used"] = total_tokens

    logger.info(
        "matching_pipeline_done",
        match_score=match_score,
        total_tokens=total_tokens,
        cost_estimate=cost_estimate,
    )
    return report_data, cost_estimate


def _clean_jd(text: str) -> str:
    import re
    text = re.sub(r"\s+", " ", text)
    return text.strip()
