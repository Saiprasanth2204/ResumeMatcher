"""Deterministic match scoring: 40% keyword, 30% critical, 20% experience, 10% soft."""
from typing import Any


def normalize_keywords(items: list[str]) -> set[str]:
    return {s.strip().lower() for s in items if s and s.strip()}


def keyword_overlap_score(jd_keywords: list[str], resume_keywords: list[str]) -> float:
    jd_set = normalize_keywords(jd_keywords)
    resume_set = normalize_keywords(resume_keywords)
    if not jd_set:
        return 1.0
    matched = len(jd_set & resume_set)
    return matched / len(jd_set)


def critical_skills_penalty(jd_critical: list[str], resume_skills: list[str]) -> float:
    """Returns 0 if any required skill missing, else 1. -10 penalty in spec = we use 0/1 then scale."""
    jd_crit = normalize_keywords(jd_critical)
    resume_set = normalize_keywords(resume_skills)
    if not jd_crit:
        return 1.0
    missing = jd_crit - resume_set
    return 0.0 if missing else 1.0


def experience_score(jd_years: str | None, resume_years: str | None) -> float:
    """1 = aligned, 0.5 = close, 0 = mismatch. Simple heuristic."""
    if not jd_years or not resume_years:
        return 0.5
    try:
        jd_val = float("".join(c for c in jd_years if c.isdigit() or c == ".")[:5] or "0")
    except (ValueError, TypeError):
        jd_val = 0
    try:
        res_val = float("".join(c for c in resume_years if c.isdigit() or c == ".")[:5] or "0")
    except (ValueError, TypeError):
        res_val = 0
    if jd_val <= 0:
        return 0.5
    diff = abs(jd_val - res_val)
    if diff <= 1:
        return 1.0
    if diff <= 3:
        return 0.5
    return 0.0


def soft_skills_score(jd_soft: list[str], resume_soft: list[str]) -> float:
    return keyword_overlap_score(jd_soft, resume_soft)


def compute_match_score(
    jd_structured: dict[str, Any],
    resume_structured: dict[str, Any],
) -> float:
    jd_hard = jd_structured.get("hard_skills") or []
    jd_soft = jd_structured.get("soft_skills") or []
    jd_critical = jd_structured.get("critical_tools") or []
    jd_years = jd_structured.get("required_years_experience")

    res_hard = resume_structured.get("hard_skills") or []
    res_soft = resume_structured.get("soft_skills") or []
    res_years = resume_structured.get("estimated_years_experience")

    kw = keyword_overlap_score(jd_hard, res_hard)
    crit = critical_skills_penalty(jd_critical, res_hard + res_soft)
    exp = experience_score(jd_years, res_years)
    soft = soft_skills_score(jd_soft, res_soft)

    # 40% keyword, 30% critical, 20% experience, 10% soft
    raw = 0.40 * kw + 0.30 * crit + 0.20 * exp + 0.10 * soft
    # Normalize 0-100; avoid inflation: scale so typical range 45-75
    score = round(raw * 100, 1)
    return min(100.0, max(0.0, score))
