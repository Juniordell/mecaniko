"""Failing unit tests for src/mecaniko/nfse.py (Module 4 — Pix + NFS-e).

RED by design — src/mecaniko/nfse.py does not exist yet.
All tests will fail with ImportError until the implementer creates that module.
"""

from datetime import datetime
from decimal import Decimal

import pytest

# These imports WILL fail until production code is written — that is the point.
from mecaniko.nfse import LoggingNFSeClient, NFSeResult, make_nfse_client  # type: ignore[import]


# ---------------------------------------------------------------------------
# Fixtures
# ---------------------------------------------------------------------------


@pytest.fixture
def client():
    """A fresh LoggingNFSeClient for each test."""
    return LoggingNFSeClient()


def _emitir_kwargs(os_numero: str = "OS-0001") -> dict:
    """Return a canonical set of keyword arguments for emitir()."""
    return {
        "os_numero": os_numero,
        "cnpj_prestador": "12.345.678/0001-90",
        "valor": Decimal("125.50"),
        "descricao": "Troca de óleo e filtro",
        "tomador_nome": "João Silva",
        "tomador_doc": None,
    }


# ---------------------------------------------------------------------------
# TestLoggingNFSeClient — emitir() contract
# ---------------------------------------------------------------------------


class TestLoggingNFSeClientEmitir:
    """Tests for LoggingNFSeClient.emitir() — FR-05."""

    @pytest.mark.fast
    def test_logging_client_returns_nfse_result(self, client):
        """emitir() must return an NFSeResult instance."""
        result = client.emitir(**_emitir_kwargs())
        assert isinstance(result, NFSeResult), (
            f"Expected NFSeResult, got {type(result).__name__}"
        )

    @pytest.mark.fast
    def test_logging_client_protocol_contains_os_numero(self, client):
        """numero_protocolo must be 'NFSE-OS-0001' when os_numero='OS-0001' (FR-05)."""
        result = client.emitir(**_emitir_kwargs(os_numero="OS-0001"))
        assert result.numero_protocolo == "NFSE-OS-0001", (
            f"Expected 'NFSE-OS-0001', got: {result.numero_protocolo!r}"
        )

    @pytest.mark.fast
    def test_logging_client_protocol_uses_different_os_numero(self, client):
        """numero_protocolo must use the actual os_numero passed in — not a hardcoded value."""
        result = client.emitir(**_emitir_kwargs(os_numero="OS-9999"))
        assert result.numero_protocolo == "NFSE-OS-9999", (
            f"Expected 'NFSE-OS-9999', got: {result.numero_protocolo!r}"
        )

    @pytest.mark.fast
    def test_logging_client_pdf_url_is_none(self, client):
        """LoggingNFSeClient must return pdf_url=None (it's a stub, not a real provider)."""
        result = client.emitir(**_emitir_kwargs())
        assert result.pdf_url is None, (
            f"Expected pdf_url=None, got: {result.pdf_url!r}"
        )

    @pytest.mark.fast
    def test_logging_client_emitida_em_is_set(self, client):
        """emitida_em must be a datetime (set to now at time of call)."""
        result = client.emitir(**_emitir_kwargs())
        assert isinstance(result.emitida_em, datetime), (
            f"Expected datetime, got {type(result.emitida_em).__name__}"
        )

    @pytest.mark.fast
    def test_logging_client_emitida_em_is_recent(self, client):
        """emitida_em must be within a few seconds of the current time."""
        import time

        before = datetime.utcnow()
        result = client.emitir(**_emitir_kwargs())
        after = datetime.utcnow()

        # Normalize to naive datetime for comparison
        emitida = result.emitida_em
        if emitida.tzinfo is not None:
            from datetime import timezone
            emitida = emitida.astimezone(timezone.utc).replace(tzinfo=None)

        delta_before = (emitida - before).total_seconds()
        delta_after = (after - emitida).total_seconds()
        assert delta_before >= -1, "emitida_em is more than 1 second before the call"
        assert delta_after >= -1, "emitida_em is more than 1 second after the call"


# ---------------------------------------------------------------------------
# TestNFSeResultDataclass — data shape
# ---------------------------------------------------------------------------


class TestNFSeResultShape:
    """NFSeResult must be a dataclass with the required fields."""

    @pytest.mark.fast
    def test_nfse_result_has_numero_protocolo(self):
        """NFSeResult must have a numero_protocolo field."""
        result = NFSeResult(
            numero_protocolo="NFSE-OS-0001",
            pdf_url=None,
            emitida_em=datetime.utcnow(),
        )
        assert result.numero_protocolo == "NFSE-OS-0001"

    @pytest.mark.fast
    def test_nfse_result_has_pdf_url(self):
        """NFSeResult must have a pdf_url field that accepts None."""
        result = NFSeResult(
            numero_protocolo="NFSE-OS-0002",
            pdf_url=None,
            emitida_em=datetime.utcnow(),
        )
        assert result.pdf_url is None

    @pytest.mark.fast
    def test_nfse_result_accepts_pdf_url_string(self):
        """NFSeResult pdf_url must also accept a string value."""
        result = NFSeResult(
            numero_protocolo="NFSE-OS-0003",
            pdf_url="https://example.com/nfse.pdf",
            emitida_em=datetime.utcnow(),
        )
        assert result.pdf_url == "https://example.com/nfse.pdf"


# ---------------------------------------------------------------------------
# TestMakeNFSeClient — factory function (FR-06)
# ---------------------------------------------------------------------------


class TestMakeNFSeClient:
    """Tests for make_nfse_client(settings) — FR-06."""

    @pytest.mark.fast
    def test_make_nfse_client_returns_logging_when_no_provider(self):
        """make_nfse_client must return a LoggingNFSeClient when settings.nfse_provider is None."""
        from unittest.mock import MagicMock

        settings = MagicMock()
        settings.nfse_provider = None

        result = make_nfse_client(settings)
        assert isinstance(result, LoggingNFSeClient), (
            f"Expected LoggingNFSeClient, got {type(result).__name__}"
        )

    @pytest.mark.fast
    def test_make_nfse_client_returns_logging_when_provider_empty_string(self):
        """make_nfse_client must return a LoggingNFSeClient when nfse_provider is an empty string."""
        from unittest.mock import MagicMock

        settings = MagicMock()
        settings.nfse_provider = ""

        result = make_nfse_client(settings)
        assert isinstance(result, LoggingNFSeClient), (
            f"Expected LoggingNFSeClient for empty provider, got {type(result).__name__}"
        )
