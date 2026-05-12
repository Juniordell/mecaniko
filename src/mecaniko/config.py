"""Application configuration via pydantic-settings."""

from functools import lru_cache

from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    anthropic_api_key: str | None = None
    openai_api_key: str | None = None
    twilio_account_sid: str | None = None
    twilio_auth_token: str | None = None
    twilio_whatsapp_from: str = "whatsapp:+14155238886"
    model_name: str = "claude-sonnet-4-6"
    database_url: str = "sqlite+aiosqlite:///./dev.db"
    qdrant_url: str = "http://localhost:6333"
    storage_path: str = "./uploads"
    # Storage backend selection. `local` writes to disk (dev). `s3` uses any
    # S3-compatible bucket (R2 recommended in production). The S3_* settings
    # below are required when storage_backend=s3.
    storage_backend: str = "local"
    s3_bucket: str | None = None
    s3_endpoint_url: str | None = None  # e.g. https://{account}.r2.cloudflarestorage.com
    s3_access_key_id: str | None = None
    s3_secret_access_key: str | None = None
    s3_public_base_url: str | None = None  # e.g. https://pub-{hash}.r2.dev or your CDN
    s3_region: str = "auto"
    base_url: str = "http://localhost:8000"
    frontend_url: str = "http://localhost:3000"

    @property
    def allowed_origins(self) -> list[str]:
        return [o.strip() for o in self.frontend_url.split(",") if o.strip()]

    @property
    def canonical_frontend_url(self) -> str:
        origins = self.allowed_origins
        return origins[0] if origins else self.frontend_url
    pix_key: str | None = None
    cnpj: str | None = None
    nfse_provider: str | None = None
    sentry_dsn: str | None = None
    focus_nfe_token: str | None = None
    focus_nfe_sandbox: bool = True
    cotacao_llm_enabled: bool = True

    # Transactional email (password reset, future invite emails).
    # Without these the system falls back to LoggingEmailClient — useful
    # in dev because the reset link gets logged so you can paste it,
    # but BLOCKS the reset-password flow in production.
    resend_api_key: str | None = None
    email_from: str | None = None  # e.g. noreply@mecaniko.com.br
    email_from_name: str | None = "Mecaniko"

    # "production" | "staging" | "development". Set ENVIRONMENT=production on
    # Railway. Used by hardening checks that must fail loudly in prod (Twilio
    # webhook without auth token, Resend without API key, etc.) and softly
    # warn in dev.
    environment: str = "development"

    # Audit log retention — entries older than this many days are pruned
    # nightly by the scheduler. LGPD-compatible default: 18 months covers
    # one annual audit cycle + a 6-month tolerance, then we minimize.
    # Set to 0 to disable the cleanup job (e.g. during a forensic window).
    audit_log_retention_days: int = 540

    @property
    def is_production(self) -> bool:
        return self.environment.lower() == "production"

    model_config = {"env_file": ".env"}


@lru_cache
def get_settings() -> Settings:
    return Settings()


def clear_settings_cache() -> None:
    get_settings.cache_clear()
