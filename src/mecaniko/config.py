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

    model_config = {"env_file": ".env"}


@lru_cache
def get_settings() -> Settings:
    return Settings()


def clear_settings_cache() -> None:
    get_settings.cache_clear()
