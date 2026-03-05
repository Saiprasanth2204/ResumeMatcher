"""LLM calls for extraction, explanation, bullet rewrite, and summary. Cost-optimized."""
import json
import time
from typing import Any

from openai import AsyncOpenAI
import structlog

from app.config import get_settings

logger = structlog.get_logger()
settings = get_settings()

_client: AsyncOpenAI | None = None


def get_client() -> AsyncOpenAI:
    global _client
    if _client is None:
        kwargs = {"api_key": settings.openai_api_key}
        if settings.openai_base_url:
            kwargs["base_url"] = settings.openai_base_url
        _client = AsyncOpenAI(**kwargs)
    return _client


async def _chat(model: str, system: str, user: str) -> tuple[str, int, float]:
    client = get_client()
    start = time.perf_counter()
    resp = await client.chat.completions.create(
        model=model,
        messages=[
            {"role": "system", "content": system},
            {"role": "user", "content": user},
        ],
        max_tokens=1024,
    )
    duration_ms = int((time.perf_counter() - start) * 1000)
    content = (resp.choices[0].message.content or "").strip()
    usage = resp.usage
    tokens = (usage.total_tokens or 0) if usage else 0
    logger.info("llm_call", model=model, tokens=tokens, duration_ms=duration_ms)
    return content, tokens, duration_ms / 1000.0


def _parse_json(text: str) -> dict[str, Any]:
    text = text.strip()
    if text.startswith("```"):
        lines = text.split("\n")
        if lines[0].startswith("```"):
            lines = lines[1:]
        if lines and lines[-1].strip() == "```":
            lines = lines[:-1]
        text = "\n".join(lines)
    return json.loads(text)


# ---- Prompts (from spec) ----

JD_EXTRACT_SYSTEM = """You are an ATS job description analyzer.
Extract structured hiring requirements.
Be precise.
Do not add explanations.
Return only valid JSON.
If something is not present, return null."""

JD_EXTRACT_USER_TEMPLATE = """Extract structured hiring requirements from this job description.
Return JSON in this format:
{
  "hard_skills": [],
  "soft_skills": [],
  "required_years_experience": "",
  "education": "",
  "certifications": [],
  "critical_tools": []
}
Rules:
- Extract only explicitly mentioned skills.
- Keep skill names short (e.g., "Python", not "Strong Python programming").
- Limit hard_skills to 25 maximum.
- "critical_tools" should include tools that appear mandatory (e.g., "must have", "required", "mandatory").

Job Description:
"""
# + \"\"\"\n{JD_TEXT}\n\"\"\"

RESUME_EXTRACT_SYSTEM = """You are an ATS resume parser.
Extract structured information.
Return only valid JSON.
Do not add commentary.
Do not hallucinate."""

RESUME_EXTRACT_USER_TEMPLATE = """Extract structured details from this resume.
Return JSON:
{
  "hard_skills": [],
  "soft_skills": [],
  "estimated_years_experience": "",
  "education": "",
  "certifications": [],
  "bullet_points": []
}
Rules:
- Only extract skills that are clearly mentioned.
- Keep skill names short.
- Estimate years of experience only if timeline is clear.
- Extract up to 20 bullet points maximum.

Resume:
"""
# + \"\"\"\n{RESUME_TEXT}\n\"\"\"

SCORE_EXPLAIN_SYSTEM = """You are an ATS scoring analyst.
Be factual and concise.
Do not exaggerate.
Do not use motivational language."""

SCORE_EXPLAIN_USER_TEMPLATE = """Given the job requirements and resume details below:
Generate:
1. A short explanation of alignment (max 120 words)
2. A list of missing critical hard skills
3. A list of partially represented skills
Be realistic. Most resumes score between 45 and 75.
Return JSON:
{{
  "explanation": "",
  "missing_critical_skills": [],
  "partial_match_skills": []
}}

Job Requirements:
{JD_STRUCTURED_JSON}

Resume Details:
{RESUME_STRUCTURED_JSON}

Calculated Match Score:
{NUMERIC_SCORE}
"""

WEAK_BULLET_SYSTEM = """You are a resume quality reviewer.
Identify weak or generic bullet points.
Be concise.
Return JSON only."""

WEAK_BULLET_USER_TEMPLATE = """From the following resume bullet points, identify up to 5 that are weak, vague, or not aligned with the job description.
Return JSON:
{{
  "weak_bullets": []
}}

Job Description:
\"\"\"
{JD_TEXT}
\"\"\"

Resume Bullet Points:
\"\"\"
{BULLET_POINTS}
\"\"\"
"""

REWRITE_SYSTEM = """You are a senior technical resume writer.
Rewrite bullet points to improve: relevance to the job description, clarity and specificity, strong action verbs, alignment with job keywords.
Rules: Do NOT invent new technologies. Do NOT fabricate metrics. If metrics exist, highlight them better. Keep each bullet under 25 words. Avoid fluff."""

REWRITE_USER_TEMPLATE = """Rewrite the following resume bullet points to better align with the job description.
Return JSON:
{{
  "rewritten_bullets": [
    {{
      "original": "",
      "improved": "",
      "reason_for_change": ""
    }}
  ]
}}

Job Description:
\"\"\"
{JD_TEXT}
\"\"\"

Weak Resume Bullet Points:
\"\"\"
{WEAK_BULLETS}
\"\"\"
"""

SUMMARY_SYSTEM = """You are a professional resume strategist.
Write a concise, tailored professional summary aligned with the job description.
Maximum 4 sentences.
No generic buzzwords.
No motivational tone.
Be direct and professional."""

SUMMARY_USER_TEMPLATE = """Write a tailored professional summary using the job description and resume information below.

Job Description:
\"\"\"
{JD_TEXT}
\"\"\"

Resume:
\"\"\"
{RESUME_TEXT}
\"\"\"
"""


async def extract_jd_structured(jd_text: str) -> tuple[dict[str, Any], int, float]:
    user = JD_EXTRACT_USER_TEMPLATE + '"""\n' + jd_text[:6000] + '\n"""'
    content, tokens, secs = await _chat(settings.llm_cheap_model, JD_EXTRACT_SYSTEM, user)
    return _parse_json(content), tokens, secs


async def extract_resume_structured(resume_text: str) -> tuple[dict[str, Any], int, float]:
    user = RESUME_EXTRACT_USER_TEMPLATE + '"""\n' + resume_text[:15000] + '\n"""'
    content, tokens, secs = await _chat(settings.llm_cheap_model, RESUME_EXTRACT_SYSTEM, user)
    return _parse_json(content), tokens, secs


async def score_explanation(
    jd_structured: dict, resume_structured: dict, numeric_score: float
) -> tuple[dict[str, Any], int, float]:
    import json as _json
    user = SCORE_EXPLAIN_USER_TEMPLATE.format(
        JD_STRUCTURED_JSON=_json.dumps(jd_structured, indent=2),
        RESUME_STRUCTURED_JSON=_json.dumps(resume_structured, indent=2),
        NUMERIC_SCORE=numeric_score,
    )
    content, tokens, secs = await _chat(settings.llm_medium_model, SCORE_EXPLAIN_SYSTEM, user)
    return _parse_json(content), tokens, secs


async def weak_bullet_detection(jd_text: str, bullet_points: str) -> tuple[dict[str, Any], int, float]:
    user = WEAK_BULLET_USER_TEMPLATE.format(
        JD_TEXT=jd_text[:6000],
        BULLET_POINTS=bullet_points[:3000],
    )
    content, tokens, secs = await _chat(settings.llm_cheap_model, WEAK_BULLET_SYSTEM, user)
    return _parse_json(content), tokens, secs


async def rewrite_bullets(jd_text: str, weak_bullets: str) -> tuple[dict[str, Any], int, float]:
    user = REWRITE_USER_TEMPLATE.format(
        JD_TEXT=jd_text[:6000],
        WEAK_BULLETS=weak_bullets[:2000],
    )
    content, tokens, secs = await _chat(settings.llm_premium_model, REWRITE_SYSTEM, user)
    return _parse_json(content), tokens, secs


async def generate_summary(jd_text: str, resume_text: str) -> tuple[str, int, float]:
    user = SUMMARY_USER_TEMPLATE.format(
        JD_TEXT=jd_text[:6000],
        RESUME_TEXT=resume_text[:8000],
    )
    content, tokens, secs = await _chat(settings.llm_premium_model, SUMMARY_SYSTEM, user)
    return content.strip(), tokens, secs
