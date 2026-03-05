"""Application configuration."""
from pydantic_settings import BaseSettings
from functools import lru_cache


class Settings(BaseSettings):
    # App
    app_name: str = "ResumeMatcher"
    debug: bool = False
    api_prefix: str = "/api/v1"

    # Database (default: SQLite for local; use PostgreSQL URL for production)
    database_url: str = "sqlite+aiosqlite:///./resumematcher.db"

    # Auth
    jwt_secret: str = "change-me-in-production-use-env"
    jwt_algorithm: str = "HS256"
    jwt_expire_minutes: int = 60 * 24 * 7  # 7 days

    # Email (Resend, optional – e.g. for password reset later)
    resend_api_key: str | None = None
    from_email: str = "ResumeMatcher <onboarding@resend.dev>"

    # LLM (OpenAI-compatible endpoints; use different base URLs for cheap/medium/premium)
    openai_api_key: str = ""
    llm_cheap_model: str = "gpt-4o-mini"
    llm_medium_model: str = "gpt-4o-mini"
    llm_premium_model: str = "gpt-4o"
    openai_base_url: str | None = None  # For Azure/other providers

    # Resume
    max_resume_size_mb: int = 3
    max_jd_chars: int = 6000

    # Razorpay
    razorpay_key_id: str = ""
    razorpay_key_secret: str = ""
    razorpay_webhook_secret: str = ""

    # Plans (report limits)
    free_plan_reports: int = 1
    paid_plan_reports_per_month: int = 10
    paid_plan_price_inr: int = 399
    single_report_price_inr: int = 199

    class Config:
        env_file = ".env"
        extra = "ignore"


@lru_cache
def get_settings() -> Settings:
    return Settings()
