"""Failing tests for GET /api/os/{id} NFS-e fields (Module 4 — Pix + NFS-e).

RED by design — GET /api/os/{id} does not yet return nfse_numero, nfse_pdf_url,
or nfse_emitida_em.  All tests will fail until the implementer extends the
get_os route handler in src/mecaniko/os/routes.py.

FR-03: GET /api/os/{id} must include nfse_numero, nfse_pdf_url, nfse_emitida_em
       in the JSON response.
"""

from decimal import Decimal
from unittest.mock import AsyncMock, MagicMock, patch
from uuid import UUID, uuid4

import pytest
from httpx import ASGITransport, AsyncClient
from mecaniko.api.main import app
from mecaniko.auth import Oficina, get_current_oficina
from mecaniko.os.routes import get_session

# ---------------------------------------------------------------------------
# Constants
# ---------------------------------------------------------------------------

_OFICINA_ID = UUID("00000000-0000-0000-0000-000000000001")
_OS_ID = uuid4()
_PILOT_KEY = "pilot-secret-key"

# ---------------------------------------------------------------------------
# Fixtures
# ---------------------------------------------------------------------------


@pytest.fixture
def mock_session():
    return AsyncMock()


@pytest.fixture
def mock_oficina():
    of = Oficina(id=_OFICINA_ID, nome="Oficina Piloto")
    of.pix_key = "11999999999"
    of.cnpj = "12.345.678/0001-90"
    return of


@pytest.fixture
async def client(mock_session, mock_oficina):
    """AsyncClient with auth and DB overrides applied to the app."""
    app.dependency_overrides[get_current_oficina] = lambda: mock_oficina
    app.dependency_overrides[get_session] = lambda: mock_session
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as c:
        yield c
    app.dependency_overrides.clear()


# ---------------------------------------------------------------------------
# Helper
# ---------------------------------------------------------------------------


def _os_row(
    *,
    status: str = "concluida",
    oficina_id: UUID | None = None,
    total: Decimal = Decimal("125.50"),
    numero: str = "OS-0001",
    nfse_numero: str | None = None,
    nfse_pdf_url: str | None = None,
    nfse_emitida_em=None,
) -> MagicMock:
    """Build a minimal OS ORM row mock with NFS-e attributes."""
    row = MagicMock()
    row.id = _OS_ID
    row.numero = numero
    row.status = status
    row.oficina_id = oficina_id or _OFICINA_ID
    row.total = total
    row.veiculo_id = uuid4()
    row.fotos = []
    row.voz_url = None
    row.descricao_transcrita = None
    row.tipo_servico = None
    row.descricao_estruturada = None
    row.itens = []
    row.total_mao_obra = Decimal("0")
    row.total_pecas = Decimal("0")
    row.token_aprovacao = None
    row.token_expira_em = None
    row.aprovado_em = None
    row.criado_em = None
    # NFS-e fields — all default to None; must appear in route response after implementation
    row.nfse_numero = nfse_numero
    row.nfse_pdf_url = nfse_pdf_url
    row.nfse_emitida_em = nfse_emitida_em
    row.mecanico_id = None
    return row


# ---------------------------------------------------------------------------
# TestGetOsNfseFields — GET /api/os/{id} returns nfse fields (FR-03)
# ---------------------------------------------------------------------------


class TestGetOsNfseFields:
    """Tests that GET /api/os/{id} includes nfse_numero, nfse_pdf_url, nfse_emitida_em (FR-03)."""

    @pytest.mark.fast
    async def test_get_os_includes_nfse_numero(self, client, mock_session):
        """When nfse_numero='NFSE-OS-0001', response must include 'nfse_numero': 'NFSE-OS-0001'.

        Fails RED because the current get_os route does not return nfse_numero.
        """
        row = _os_row(nfse_numero="NFSE-OS-0001")

        with patch("mecaniko.os.routes.OSRepository") as mock_repo_cls:
            mock_repo_cls.return_value.find_by_id = AsyncMock(return_value=row)

            resp = await client.get(
                f"/api/os/{_OS_ID}",
                headers={"Authorization": f"Bearer {_PILOT_KEY}"},
            )

        assert resp.status_code == 200, f"Expected 200, got {resp.status_code}: {resp.text}"
        data = resp.json()
        assert "nfse_numero" in data, (
            f"Response must include 'nfse_numero'. Got keys: {list(data.keys())}"
        )
        assert data["nfse_numero"] == "NFSE-OS-0001", (
            f"Expected nfse_numero='NFSE-OS-0001', got: {data['nfse_numero']!r}"
        )

    @pytest.mark.fast
    async def test_get_os_nfse_numero_is_none_when_not_set(self, client, mock_session):
        """When nfse_numero=None, response must include 'nfse_numero': null.

        Fails RED because the current get_os route does not return nfse_numero.
        """
        row = _os_row(nfse_numero=None)

        with patch("mecaniko.os.routes.OSRepository") as mock_repo_cls:
            mock_repo_cls.return_value.find_by_id = AsyncMock(return_value=row)

            resp = await client.get(
                f"/api/os/{_OS_ID}",
                headers={"Authorization": f"Bearer {_PILOT_KEY}"},
            )

        assert resp.status_code == 200
        data = resp.json()
        assert "nfse_numero" in data, (
            f"'nfse_numero' key must be present even when None. Got keys: {list(data.keys())}"
        )
        assert data["nfse_numero"] is None, (
            f"Expected nfse_numero=null, got: {data['nfse_numero']!r}"
        )

    @pytest.mark.fast
    async def test_get_os_includes_nfse_pdf_url(self, client, mock_session):
        """Response must include 'nfse_pdf_url' key (may be None).

        Fails RED because the current get_os route does not return nfse_pdf_url.
        """
        row = _os_row(nfse_pdf_url=None)

        with patch("mecaniko.os.routes.OSRepository") as mock_repo_cls:
            mock_repo_cls.return_value.find_by_id = AsyncMock(return_value=row)

            resp = await client.get(
                f"/api/os/{_OS_ID}",
                headers={"Authorization": f"Bearer {_PILOT_KEY}"},
            )

        assert resp.status_code == 200
        data = resp.json()
        assert "nfse_pdf_url" in data, (
            f"Response must include 'nfse_pdf_url' key. Got keys: {list(data.keys())}"
        )

    @pytest.mark.fast
    async def test_get_os_includes_nfse_emitida_em(self, client, mock_session):
        """Response must include 'nfse_emitida_em' key (may be None).

        Fails RED because the current get_os route does not return nfse_emitida_em.
        """
        row = _os_row(nfse_emitida_em=None)

        with patch("mecaniko.os.routes.OSRepository") as mock_repo_cls:
            mock_repo_cls.return_value.find_by_id = AsyncMock(return_value=row)

            resp = await client.get(
                f"/api/os/{_OS_ID}",
                headers={"Authorization": f"Bearer {_PILOT_KEY}"},
            )

        assert resp.status_code == 200
        data = resp.json()
        assert "nfse_emitida_em" in data, (
            f"Response must include 'nfse_emitida_em' key. Got keys: {list(data.keys())}"
        )

    @pytest.mark.fast
    async def test_get_os_nfse_fields_present_for_pago_status(self, client, mock_session):
        """For a 'pago' OS with nfse_numero='NFSE-OS-0042', all three nfse fields must appear.

        Fails RED because the current get_os route does not return any nfse fields.
        """
        row = _os_row(
            status="pago",
            numero="OS-0042",
            nfse_numero="NFSE-OS-0042",
            nfse_pdf_url="https://nfse.example.com/OS-0042.pdf",
            nfse_emitida_em=None,
        )

        with patch("mecaniko.os.routes.OSRepository") as mock_repo_cls:
            mock_repo_cls.return_value.find_by_id = AsyncMock(return_value=row)

            resp = await client.get(
                f"/api/os/{_OS_ID}",
                headers={"Authorization": f"Bearer {_PILOT_KEY}"},
            )

        assert resp.status_code == 200, f"Expected 200, got {resp.status_code}: {resp.text}"
        data = resp.json()

        for field in ("nfse_numero", "nfse_pdf_url", "nfse_emitida_em"):
            assert field in data, (
                f"Response must include '{field}'. Got keys: {list(data.keys())}"
            )

        assert data["nfse_numero"] == "NFSE-OS-0042", (
            f"Expected nfse_numero='NFSE-OS-0042', got: {data['nfse_numero']!r}"
        )
        assert data["nfse_pdf_url"] == "https://nfse.example.com/OS-0042.pdf", (
            f"Expected nfse_pdf_url='https://nfse.example.com/OS-0042.pdf', "
            f"got: {data['nfse_pdf_url']!r}"
        )
