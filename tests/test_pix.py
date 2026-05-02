"""Failing unit tests for src/mecaniko/pix.py (Module 4 — Pix + NFS-e).

RED by design — src/mecaniko/pix.py does not exist yet.
All tests will fail with ImportError until the implementer creates that module.
"""

import base64
import re
from decimal import Decimal

import pytest

# These imports WILL fail until production code is written — that is the point.
from mecaniko.pix import build_pix_payload, build_pix_qr  # type: ignore[import]

# ---------------------------------------------------------------------------
# Fixtures
# ---------------------------------------------------------------------------

PIX_KEY = "11999999999"
VALOR = Decimal("50.00")
NOME = "Oficina Piloto"
CIDADE = "Porto Alegre"
REFERENCIA = "OS-0001"


@pytest.fixture
def payload():
    """Build a canonical Pix EMV payload for reuse across tests."""
    return build_pix_payload(
        pix_key=PIX_KEY,
        valor=VALOR,
        nome_beneficiario=NOME,
        cidade=CIDADE,
        referencia=REFERENCIA,
    )


# ---------------------------------------------------------------------------
# TestBuildPixPayload — EMV BR Code structure
# ---------------------------------------------------------------------------


class TestBuildPixPayload:
    """Tests for build_pix_payload — verifies EMV BR Code spec compliance."""

    @pytest.mark.fast
    def test_payload_starts_with_000201(self, payload):
        """EMV BR Code payloads MUST start with the Point-of-Initiation field '000201'."""
        assert payload.startswith("000201"), (
            f"Expected payload to start with '000201', got: {payload[:10]!r}"
        )

    @pytest.mark.fast
    def test_payload_ends_with_crc16(self, payload):
        """EMV BR Code payloads MUST end with CRC-16 field '6304XXXX' (4 hex digits)."""
        # The CRC field is always the last 8 characters: "6304" + 4 hex chars
        assert len(payload) >= 8, "Payload is too short to contain a CRC field"
        crc_tag = payload[-8:-4]
        crc_value = payload[-4:]
        assert crc_tag == "6304", (
            f"Expected CRC tag '6304', got: {crc_tag!r}"
        )
        assert re.fullmatch(r"[0-9A-Fa-f]{4}", crc_value), (
            f"Expected 4 hex digits as CRC value, got: {crc_value!r}"
        )

    @pytest.mark.fast
    def test_payload_contains_pix_key(self, payload):
        """The Pix key must appear verbatim inside the EMV payload."""
        assert PIX_KEY in payload, (
            f"Expected pix_key '{PIX_KEY}' to appear in payload:\n{payload}"
        )

    @pytest.mark.fast
    def test_payload_contains_amount(self):
        """The amount '50.00' must appear in the payload when valor=Decimal('50.00')."""
        p = build_pix_payload(
            pix_key=PIX_KEY,
            valor=Decimal("50.00"),
            nome_beneficiario=NOME,
            cidade=CIDADE,
            referencia=REFERENCIA,
        )
        assert "50.00" in p, (
            f"Expected amount '50.00' in payload:\n{p}"
        )

    @pytest.mark.fast
    def test_payload_contains_reference(self, payload):
        """The referencia string 'OS-0001' must appear in the payload."""
        assert REFERENCIA in payload, (
            f"Expected referencia '{REFERENCIA}' in payload:\n{payload}"
        )

    @pytest.mark.fast
    def test_payload_contains_gui_br_gov_bcb_pix(self, payload):
        """The Pix GUI 'br.gov.bcb.pix' MUST appear in every compliant EMV payload."""
        assert "br.gov.bcb.pix" in payload, (
            f"Expected GUI 'br.gov.bcb.pix' in payload:\n{payload}"
        )

    @pytest.mark.fast
    def test_different_amounts_produce_different_payloads(self):
        """Two payloads with different valores must not be equal."""
        p1 = build_pix_payload(
            pix_key=PIX_KEY, valor=Decimal("10.00"),
            nome_beneficiario=NOME, cidade=CIDADE, referencia=REFERENCIA,
        )
        p2 = build_pix_payload(
            pix_key=PIX_KEY, valor=Decimal("200.00"),
            nome_beneficiario=NOME, cidade=CIDADE, referencia=REFERENCIA,
        )
        assert p1 != p2


# ---------------------------------------------------------------------------
# TestBuildPixQr — base64 PNG output
# ---------------------------------------------------------------------------


class TestBuildPixQr:
    """Tests for build_pix_qr — verifies it returns a valid base64-encoded PNG."""

    @pytest.mark.fast
    def test_build_pix_qr_returns_nonempty_base64(self, payload):
        """build_pix_qr must return a non-empty string that is valid base64."""
        result = build_pix_qr(payload)
        assert isinstance(result, str), "build_pix_qr must return a str"
        assert len(result) > 0, "build_pix_qr must not return an empty string"
        # Must be decodable as base64 without raising
        decoded = base64.b64decode(result)
        assert len(decoded) > 0, "Decoded base64 bytes must not be empty"

    @pytest.mark.fast
    def test_build_pix_qr_has_no_data_prefix(self, payload):
        """build_pix_qr must return raw base64 — NOT a data URI like 'data:image/png;base64,...'."""
        result = build_pix_qr(payload)
        assert not result.startswith("data:"), (
            "build_pix_qr must return bare base64, not a data URI"
        )

    @pytest.mark.fast
    def test_build_pix_qr_decodes_to_png(self, payload):
        """Decoded bytes must start with the PNG magic bytes (\\x89PNG)."""
        result = build_pix_qr(payload)
        decoded = base64.b64decode(result)
        # PNG magic: 89 50 4E 47 0D 0A 1A 0A
        assert decoded[:4] == b"\x89PNG", (
            f"Expected PNG magic bytes, got: {decoded[:4]!r}"
        )
