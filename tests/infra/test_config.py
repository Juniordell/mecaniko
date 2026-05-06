"""Failing tests for src.mecaniko.config.Settings.

These tests are RED by design — the production Settings class does not yet
expose database_url (aiosqlite variant), storage_path, base_url,
openai_api_key, or whatsapp_api_key.  get_settings() caching is also
untested.  All failures should surface as AttributeError or assertion
errors once the import succeeds.
"""

from mecaniko.config import Settings, get_settings


class TestSettingsDefaults:
    """Settings fields must have correct documented defaults."""

    def test_model_name_default(self):
        settings = Settings()
        assert settings.model_name == "claude-sonnet-4-6"

    def test_database_url_default(self):
        """Must use the aiosqlite async driver, not the plain sqlite driver."""
        settings = Settings()
        assert settings.database_url == "sqlite+aiosqlite:///./dev.db"

    def test_storage_path_default(self):
        settings = Settings()
        assert settings.storage_path == "./uploads"

    def test_base_url_default(self):
        settings = Settings()
        assert settings.base_url == "http://localhost:8000"

    def test_openai_api_key_is_none_by_default(self, monkeypatch):
        monkeypatch.delenv("OPENAI_API_KEY", raising=False)
        settings = Settings()
        assert settings.openai_api_key is None

    def test_twilio_account_sid_is_none_by_default(self, monkeypatch):
        monkeypatch.delenv("TWILIO_ACCOUNT_SID", raising=False)
        settings = Settings()
        assert settings.twilio_account_sid is None


class TestGetSettings:
    """get_settings() must return a cached (identical) instance."""

    def test_get_settings_returns_settings_instance(self):
        result = get_settings()
        assert isinstance(result, Settings)

    def test_get_settings_is_cached(self):
        """Two calls must return the exact same object (lru_cache)."""
        first = get_settings()
        second = get_settings()
        assert first is second
