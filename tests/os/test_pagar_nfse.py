"""Failing tests for OSService.pagar NFS-e integration (Module 4 — Pix + NFS-e).

RED by design — OSService.pagar does not yet call nfse_client, and
OSRepository does not have store_nfse.  All tests will fail until the
implementer extends service.py, repository.py, and routes.py.
"""

from datetime import datetime, timezone
from decimal import Decimal
from unittest.mock import AsyncMock, MagicMock, patch
from uuid import UUID, uuid4

import pytest
from httpx import ASGITransport, AsyncClient
from mecaniko.api.main import app
from mecaniko.auth import Oficina, get_current_oficina
from mecaniko.os.routes import get_session
from mecaniko.os.service import OSService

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
def mock_os_repo():
    return AsyncMock()


@pytest.fixture
def mock_cliente_repo():
    return AsyncMock()


@pytest.fixture
def mock_veiculo_repo():
    return AsyncMock()


@pytest.fixture
def mock_whatsapp():
    m = MagicMock()
    m.send_template_async = AsyncMock()
    return m



@pytest.fixture
def mock_nfse_client():
    """A mock NFS-e client whose emitir() returns a fake NFSeResult."""
    client = MagicMock()
    result = MagicMock()
    result.numero_protocolo = "NFSE-OS-0001"
    result.pdf_url = None
    result.emitida_em = datetime.now(timezone.utc)
    client.emitir.return_value = result
    return client


@pytest.fixture
def service(mock_os_repo, mock_cliente_repo, mock_veiculo_repo, mock_whatsapp, mock_nfse_client):
    """OSService wired with a mock nfse_client — will fail until nfse_client param exists."""
    return OSService(
        os_repo=mock_os_repo,
        cliente_repo=mock_cliente_repo,
        veiculo_repo=mock_veiculo_repo,
        whatsapp=mock_whatsapp,
        nfse_client=mock_nfse_client,  # NEW param — does not exist yet
    )


# ---------------------------------------------------------------------------
# Helper
# ---------------------------------------------------------------------------


def _make_os_row(
    *,
    status: str = "concluida",
    numero: str = "OS-0001",
    total: Decimal = Decimal("125.50"),
    descricao_estruturada: str | None = "Troca de óleo",
) -> MagicMock:
    row = MagicMock()
    row.id = _OS_ID
    row.numero = numero
    row.status = status
    row.total = total
    row.descricao_estruturada = descricao_estruturada
    row.veiculo_id = uuid4()
    return row


# ---------------------------------------------------------------------------
# TestPagarNFSeServiceCalls — OSService.pagar calls nfse_client and store_nfse
# ---------------------------------------------------------------------------


class TestPagarNFSeServiceCalls:
    """Tests that OSService.pagar integrates with NFS-e (FR-03)."""

    @pytest.mark.fast
    async def test_pagar_calls_nfse_emitir(
        self, service, mock_os_repo, mock_session, mock_nfse_client
    ):
        """pagar() must call nfse_client.emitir() with os_numero and valor (FR-03)."""
        os_row = _make_os_row(status="concluida", numero="OS-0001", total=Decimal("125.50"))
        mock_os_repo.find_by_id.return_value = os_row

        await service.pagar(
            session=mock_session,
            os_id=_OS_ID,
            cliente_telefone="11999999999",
        )

        mock_nfse_client.emitir.assert_called_once()
        call_kwargs = mock_nfse_client.emitir.call_args.kwargs
        assert call_kwargs.get("os_numero") == "OS-0001", (
            f"Expected os_numero='OS-0001', got: {call_kwargs.get('os_numero')!r}"
        )
        assert call_kwargs.get("valor") == Decimal("125.50"), (
            f"Expected valor=125.50, got: {call_kwargs.get('valor')!r}"
        )

    @pytest.mark.fast
    async def test_pagar_stores_nfse_result(
        self, service, mock_os_repo, mock_session, mock_nfse_client
    ):
        """After emitir(), pagar() must call os_repo.store_nfse with the protocol number (FR-04)."""
        os_row = _make_os_row(status="concluida")
        mock_os_repo.find_by_id.return_value = os_row

        await service.pagar(
            session=mock_session,
            os_id=_OS_ID,
            cliente_telefone="11999999999",
        )

        mock_os_repo.store_nfse.assert_called_once()
        call_kwargs = mock_os_repo.store_nfse.call_args.kwargs
        assert call_kwargs.get("numero") == "NFSE-OS-0001", (
            f"Expected numero='NFSE-OS-0001', got: {call_kwargs.get('numero')!r}"
        )

    @pytest.mark.fast
    async def test_pagar_stores_nfse_pdf_url(
        self, service, mock_os_repo, mock_session, mock_nfse_client
    ):
        """store_nfse must be called with pdf_url from the NFSeResult."""
        os_row = _make_os_row(status="concluida")
        mock_os_repo.find_by_id.return_value = os_row

        await service.pagar(
            session=mock_session,
            os_id=_OS_ID,
            cliente_telefone="11999999999",
        )

        call_kwargs = mock_os_repo.store_nfse.call_args.kwargs
        # pdf_url must be present (even if None)
        assert "pdf_url" in call_kwargs, (
            "store_nfse must be called with pdf_url kwarg"
        )

    @pytest.mark.fast
    async def test_pagar_set_status_called_before_nfse(
        self, service, mock_os_repo, mock_session, mock_nfse_client
    ):
        """set_status('pago') must be called before nfse_client.emitir()."""
        call_order = []

        async def fake_set_status(*args, **kwargs):
            call_order.append("set_status")

        mock_nfse_client.emitir.side_effect = lambda **kw: (
            call_order.append("emitir") or MagicMock(
                numero_protocolo="NFSE-OS-0001",
                pdf_url=None,
                emitida_em=datetime.now(timezone.utc),
            )
        )

        mock_os_repo.set_status = AsyncMock(side_effect=fake_set_status)

        os_row = _make_os_row(status="concluida")
        mock_os_repo.find_by_id.return_value = os_row

        await service.pagar(
            session=mock_session,
            os_id=_OS_ID,
            cliente_telefone="11999999999",
        )

        assert "set_status" in call_order, "set_status was never called"
        assert "emitir" in call_order, "emitir was never called"
        assert call_order.index("set_status") < call_order.index("emitir"), (
            "set_status must be called before nfse_client.emitir"
        )


# ---------------------------------------------------------------------------
# TestPagarNFSeResilient — pagar succeeds even when emitir raises (NFR-02)
# ---------------------------------------------------------------------------


class TestPagarNFSeResilient:
    """Tests that pagar() does not propagate NFS-e errors (NFR-02, FR-05 AC)."""

    @pytest.mark.fast
    async def test_pagar_succeeds_when_nfse_raises(
        self, service, mock_os_repo, mock_session, mock_nfse_client
    ):
        """When nfse_client.emitir() raises an exception, pagar() must not re-raise it.

        The OS must still be set to 'pago'.
        """
        mock_nfse_client.emitir.side_effect = RuntimeError("NFS-e provider unavailable")

        os_row = _make_os_row(status="concluida")
        mock_os_repo.find_by_id.return_value = os_row

        # Must NOT raise — NFR-02 says NFS-e failure must not block pagar
        await service.pagar(
            session=mock_session,
            os_id=_OS_ID,
            cliente_telefone="11999999999",
        )

        # OS must still be set to 'pago'
        mock_os_repo.set_status.assert_called_once()
        set_status_args = str(mock_os_repo.set_status.call_args)
        assert "pago" in set_status_args, (
            "set_status must still be called with 'pago' even when NFS-e fails"
        )

    @pytest.mark.fast
    async def test_pagar_succeeds_when_store_nfse_raises(
        self, service, mock_os_repo, mock_session
    ):
        """When store_nfse raises, pagar() must not re-raise."""
        mock_os_repo.store_nfse = AsyncMock(side_effect=Exception("DB write failed"))

        os_row = _make_os_row(status="concluida")
        mock_os_repo.find_by_id.return_value = os_row

        # Must NOT raise
        await service.pagar(
            session=mock_session,
            os_id=_OS_ID,
            cliente_telefone="11999999999",
        )

        # set_status must still have been called
        mock_os_repo.set_status.assert_called_once()


# ---------------------------------------------------------------------------
# TestPagarRouteNFSeResponse — POST /api/os/{id}/pagar returns nfse_numero
# ---------------------------------------------------------------------------


class TestPagarRouteNFSeResponse:
    """Tests that POST /api/os/{id}/pagar response includes nfse_numero (FR-03 AC).

    These tests directly invoke the route handler without mocking OSService,
    so they test the actual route response shape.  They will fail until the
    route is updated to include nfse_numero in its return dict.
    """

    @pytest.fixture
    def mock_oficina(self):
        of = Oficina(id=_OFICINA_ID, nome="Oficina Piloto")
        of.pix_key = "11999999999"
        of.cnpj = "12.345.678/0001-90"
        return of

    @pytest.fixture
    async def client(self, mock_session, mock_oficina):
        """AsyncClient with auth and DB overrides."""
        app.dependency_overrides[get_current_oficina] = lambda: mock_oficina
        app.dependency_overrides[get_session] = lambda: mock_session
        async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as c:
            yield c
        app.dependency_overrides.clear()

    @pytest.mark.fast
    async def test_pagar_route_returns_nfse_numero(self, client, mock_session):
        """POST /api/os/{id}/pagar must return JSON with 'nfse_numero' field.

        Fails RED because the current route returns {"status": "pago", "os_id": ...}
        without 'nfse_numero'.
        """
        os_row = _make_os_row(status="concluida", numero="OS-0001")

        with (
            patch("mecaniko.os.routes.OSRepository") as mock_repo_cls,
            patch("mecaniko.os.routes._get_cliente_telefone", new=AsyncMock(return_value="")),
            patch("mecaniko.os.routes._service") as mock_service_factory,
        ):
            mock_repo_cls.return_value.find_by_id = AsyncMock(return_value=os_row)

            mock_svc = MagicMock()
            # pagar returns None (current signature) — route must derive nfse_numero
            mock_svc.pagar = AsyncMock(return_value=None)
            mock_service_factory.return_value = mock_svc

            resp = await client.post(
                f"/api/os/{_OS_ID}/pagar",
                headers={"Authorization": f"Bearer {_PILOT_KEY}"},
            )

        # The route must include nfse_numero in its response
        assert resp.status_code == 200, f"Expected 200, got {resp.status_code}: {resp.text}"
        data = resp.json()
        assert "nfse_numero" in data, (
            f"Response must include 'nfse_numero'. Got keys: {list(data.keys())}"
        )

    @pytest.mark.fast
    async def test_pagar_route_nfse_numero_is_string_or_none(self, client, mock_session):
        """POST /api/os/{id}/pagar: nfse_numero must be a string or null — never missing.

        Fails RED because the current route does not return nfse_numero at all.
        """
        os_row = _make_os_row(status="concluida")

        with (
            patch("mecaniko.os.routes.OSRepository") as mock_repo_cls,
            patch("mecaniko.os.routes._get_cliente_telefone", new=AsyncMock(return_value="")),
            patch("mecaniko.os.routes._service") as mock_service_factory,
        ):
            mock_repo_cls.return_value.find_by_id = AsyncMock(return_value=os_row)

            mock_svc = MagicMock()
            mock_svc.pagar = AsyncMock(return_value=None)
            mock_service_factory.return_value = mock_svc

            resp = await client.post(
                f"/api/os/{_OS_ID}/pagar",
                headers={"Authorization": f"Bearer {_PILOT_KEY}"},
            )

        assert resp.status_code == 200
        data = resp.json()
        # nfse_numero must be present (may be None if NFS-e failed)
        assert "nfse_numero" in data, (
            f"'nfse_numero' key must exist in pagar response. Got: {list(data.keys())}"
        )
        assert data["nfse_numero"] is None or isinstance(data["nfse_numero"], str), (
            f"nfse_numero must be str or None, got: {type(data['nfse_numero'])}"
        )
