"""Failing tests for OSService.concluir Pix integration and POST /api/os/{id}/concluir route.

RED by design — OSService.concluir does not yet accept a pix_copia_cola param,
TEMPLATE_PIX does not exist in mecaniko.os.templates, and the concluir route
does not yet call build_pix_payload / build_pix_qr.  All tests will fail until
the implementer extends service.py, templates.py, and routes.py.

FR-01: OSService.concluir sends TEMPLATE_PIX when pix_copia_cola is provided.
FR-02: POST /api/os/{id}/concluir route computes pix payload and passes it to the service.
"""

from decimal import Decimal
from unittest.mock import AsyncMock, MagicMock, patch
from uuid import UUID, uuid4

import pytest
from httpx import ASGITransport, AsyncClient
from mecaniko.api.main import app
from mecaniko.auth import Oficina, get_current_oficina
from mecaniko.os.routes import get_session
from mecaniko.os.service import OSService

# This import WILL fail RED until the implementer adds TEMPLATE_PIX to templates.py

# ---------------------------------------------------------------------------
# Constants
# ---------------------------------------------------------------------------

_OFICINA_ID = UUID("00000000-0000-0000-0000-000000000001")
_OS_ID = uuid4()
_PILOT_KEY = "pilot-secret-key"
_PIX_KEY = "11999999999"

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
def service(mock_os_repo, mock_cliente_repo, mock_veiculo_repo, mock_whatsapp):
    """OSService wired with mock collaborators."""
    return OSService(
        os_repo=mock_os_repo,
        cliente_repo=mock_cliente_repo,
        veiculo_repo=mock_veiculo_repo,
        whatsapp=mock_whatsapp,
    )


# ---------------------------------------------------------------------------
# Helper
# ---------------------------------------------------------------------------


def _make_os_row(
    *,
    status: str = "em_andamento",
    numero: str = "OS-0001",
    total: Decimal = Decimal("125.50"),
    nfse_numero: str | None = None,
    nfse_pdf_url: str | None = None,
    nfse_emitida_em=None,
) -> MagicMock:
    row = MagicMock()
    row.id = _OS_ID
    row.numero = numero
    row.status = status
    row.total = total
    row.veiculo_id = uuid4()
    row.veiculo_descricao = "Fiat Uno 2015"
    row.nfse_numero = nfse_numero
    row.nfse_pdf_url = nfse_pdf_url
    row.nfse_emitida_em = nfse_emitida_em
    return row


# ---------------------------------------------------------------------------
# TestConcluirPixTemplate — OSService.concluir sends TEMPLATE_PIX (FR-01)
# ---------------------------------------------------------------------------


class TestConcluirPixTemplate:
    """Tests that OSService.concluir integrates with TEMPLATE_PIX (FR-01)."""

    @pytest.mark.fast
    async def test_concluir_sends_template_pix_when_provided(
        self, service, mock_os_repo, mock_session, mock_whatsapp
    ):
        """When pix_copia_cola is provided, send_template_async is called with 'os_pix_cobranca'.

        Fails RED because concluir() does not yet accept pix_copia_cola param.
        """
        os_row = _make_os_row(status="em_andamento")
        mock_os_repo.find_by_id.return_value = os_row

        await service.concluir(
            mock_session,
            os_id=_OS_ID,
            oficina_nome="Oficina Piloto",
            cliente_telefone="11999999999",
            pix_copia_cola="FAKEPIX",
        )

        # At least one send_template_async call must use TEMPLATE_PIX ("os_pix_cobranca")
        template_names_called = [
            c.kwargs.get("template") or (c.args[0] if c.args else None)
            for c in mock_whatsapp.send_template_async.call_args_list
        ]
        assert "os_pix_cobranca" in template_names_called, (
            f"Expected 'os_pix_cobranca' in send_template_async calls. Got: {template_names_called}"
        )

    @pytest.mark.fast
    async def test_concluir_does_not_send_template_async_pix_when_none(
        self, service, mock_os_repo, mock_session, mock_whatsapp
    ):
        """When pix_copia_cola=None, send_template_async must NOT be called with 'os_pix_cobranca'.

        Fails RED because concluir() does not yet accept pix_copia_cola param.
        """
        os_row = _make_os_row(status="em_andamento")
        mock_os_repo.find_by_id.return_value = os_row

        await service.concluir(
            mock_session,
            os_id=_OS_ID,
            oficina_nome="Oficina Piloto",
            cliente_telefone="11999999999",
            pix_copia_cola=None,
        )

        template_names_called = [
            c.kwargs.get("template") or (c.args[0] if c.args else None)
            for c in mock_whatsapp.send_template_async.call_args_list
        ]
        assert "os_pix_cobranca" not in template_names_called, (
            f"Expected 'os_pix_cobranca' NOT to appear when pix_copia_cola=None. "
            f"Got: {template_names_called}"
        )

    @pytest.mark.fast
    async def test_concluir_pix_vars_contain_copia_cola(
        self, service, mock_os_repo, mock_session, mock_whatsapp
    ):
        """When pix_copia_cola='FAKEPIX123', its value must appear in the variables dict.

        Fails RED because concluir() does not yet accept pix_copia_cola param.
        """
        os_row = _make_os_row(status="em_andamento")
        mock_os_repo.find_by_id.return_value = os_row

        await service.concluir(
            mock_session,
            os_id=_OS_ID,
            oficina_nome="Oficina Piloto",
            cliente_telefone="11999999999",
            pix_copia_cola="FAKEPIX123",
        )

        # Find the send_template_async call for "os_pix_cobranca" and inspect its variables
        pix_call = None
        for c in mock_whatsapp.send_template_async.call_args_list:
            template = c.kwargs.get("template") or (c.args[0] if c.args else None)
            if template == "os_pix_cobranca":
                pix_call = c
                break

        assert pix_call is not None, (
            "send_template_async was never called with template='os_pix_cobranca'"
        )

        variables = pix_call.kwargs.get("variables") or {}
        assert "FAKEPIX123" in variables.values(), (
            f"Expected 'FAKEPIX123' to appear in variables values. Got: {variables}"
        )

    @pytest.mark.fast
    async def test_concluir_sends_pronto_and_pix_both(
        self, service, mock_os_repo, mock_session, mock_whatsapp
    ):
        """When pix_copia_cola is provided, both 'os_veiculo_pronto' and 'os_pix_cobranca' are sent.

        Fails RED because concluir() does not yet accept pix_copia_cola param.
        """
        os_row = _make_os_row(status="em_andamento")
        mock_os_repo.find_by_id.return_value = os_row

        await service.concluir(
            mock_session,
            os_id=_OS_ID,
            oficina_nome="Oficina Piloto",
            cliente_telefone="11999999999",
            pix_copia_cola="FAKEPIX_BOTH",
        )

        template_names_called = [
            c.kwargs.get("template") or (c.args[0] if c.args else None)
            for c in mock_whatsapp.send_template_async.call_args_list
        ]
        assert "os_veiculo_pronto" in template_names_called, (
            "Expected 'os_veiculo_pronto' in send_template_async calls. "
            f"Got: {template_names_called}"
        )
        assert "os_pix_cobranca" in template_names_called, (
            "Expected 'os_pix_cobranca' in send_template_async calls. "
            f"Got: {template_names_called}"
        )
        call_count = mock_whatsapp.send_template_async.call_count
        assert call_count >= 2, (
            f"Expected at least 2 send_template_async calls, got {call_count}"
        )


# ---------------------------------------------------------------------------
# TestConcluirRoutePixPayload — POST /api/os/{id}/concluir computes Pix (FR-02)
# ---------------------------------------------------------------------------


class TestConcluirRoutePixPayload:
    """Tests that POST /api/os/{id}/concluir calls build_pix_payload (FR-02)."""

    @pytest.fixture
    def mock_oficina(self):
        of = Oficina(id=_OFICINA_ID, nome="Oficina Piloto")
        of.pix_key = _PIX_KEY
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
    async def test_concluir_route_calls_build_pix_payload(self, client, mock_session):
        """POST /api/os/{id}/concluir must call build_pix_payload exactly once.

        Fails RED because the current concluir route does not call build_pix_payload.
        """
        os_row = _make_os_row(status="em_andamento")

        with (
            patch("mecaniko.os.routes.OSRepository") as mock_repo_cls,
            patch("mecaniko.os.routes._service") as mock_service_factory,
            patch(
                "mecaniko.os.routes._get_cliente_telefone",
                new=AsyncMock(return_value="11999999999"),
            ),
            patch(
                "mecaniko.os.routes.build_pix_payload", return_value="FAKEPAYLOAD"
            ) as mock_build_payload,
            patch("mecaniko.os.routes.build_pix_qr", return_value="FAKEQR=="),
        ):
            mock_repo_cls.return_value.find_by_id = AsyncMock(return_value=os_row)
            mock_svc = MagicMock()
            mock_svc.concluir = AsyncMock(return_value=None)
            mock_service_factory.return_value = mock_svc

            await client.post(
                f"/api/os/{_OS_ID}/concluir",
                headers={"Authorization": f"Bearer {_PILOT_KEY}"},
            )

        mock_build_payload.assert_called_once(), (
            f"Expected build_pix_payload to be called exactly once. "
            f"Call count: {mock_build_payload.call_count}"
        )

    @pytest.mark.fast
    async def test_concluir_route_passes_pix_key_to_payload(self, client, mock_session):
        """build_pix_payload must be called with pix_key equal to oficina.pix_key.

        Fails RED because the current concluir route does not call build_pix_payload.
        """
        os_row = _make_os_row(status="em_andamento")

        with (
            patch("mecaniko.os.routes.OSRepository") as mock_repo_cls,
            patch("mecaniko.os.routes._service") as mock_service_factory,
            patch(
                "mecaniko.os.routes._get_cliente_telefone",
                new=AsyncMock(return_value="11999999999"),
            ),
            patch(
                "mecaniko.os.routes.build_pix_payload", return_value="FAKEPAYLOAD"
            ) as mock_build_payload,
            patch("mecaniko.os.routes.build_pix_qr", return_value="FAKEQR=="),
        ):
            mock_repo_cls.return_value.find_by_id = AsyncMock(return_value=os_row)
            mock_svc = MagicMock()
            mock_svc.concluir = AsyncMock(return_value=None)
            mock_service_factory.return_value = mock_svc

            await client.post(
                f"/api/os/{_OS_ID}/concluir",
                headers={"Authorization": f"Bearer {_PILOT_KEY}"},
            )

        call_kwargs = mock_build_payload.call_args.kwargs
        assert call_kwargs.get("pix_key") == _PIX_KEY, (
            f"Expected build_pix_payload called with pix_key='{_PIX_KEY}'. "
            f"Got: {call_kwargs}"
        )

    @pytest.mark.fast
    async def test_concluir_route_passes_pix_copia_cola_to_service(self, client, mock_session):
        """service.concluir() must be called with pix_copia_cola equal to build_pix_payload
        return value.

        Fails RED because the current concluir route does not pass pix_copia_cola to the service.
        """
        os_row = _make_os_row(status="em_andamento")
        fake_payload = "000201TESTPAYLOAD6304ABCD"

        with (
            patch("mecaniko.os.routes.OSRepository") as mock_repo_cls,
            patch("mecaniko.os.routes._service") as mock_service_factory,
            patch(
                "mecaniko.os.routes._get_cliente_telefone",
                new=AsyncMock(return_value="11999999999"),
            ),
            patch("mecaniko.os.routes.build_pix_payload", return_value=fake_payload),
            patch("mecaniko.os.routes.build_pix_qr", return_value="FAKEQR=="),
        ):
            mock_repo_cls.return_value.find_by_id = AsyncMock(return_value=os_row)
            mock_svc = MagicMock()
            mock_svc.concluir = AsyncMock(return_value=None)
            mock_service_factory.return_value = mock_svc

            await client.post(
                f"/api/os/{_OS_ID}/concluir",
                headers={"Authorization": f"Bearer {_PILOT_KEY}"},
            )

        mock_svc.concluir.assert_called_once()
        concluir_kwargs = mock_svc.concluir.call_args.kwargs
        assert concluir_kwargs.get("pix_copia_cola") == fake_payload, (
            f"Expected service.concluir called with pix_copia_cola='{fake_payload}'. "
            f"Got: {concluir_kwargs}"
        )

    @pytest.mark.fast
    async def test_concluir_route_returns_200(self, client, mock_session):
        """POST /api/os/{id}/concluir must return HTTP 200.

        This basic shape test will fail RED if the route signature breaks after
        the build_pix_payload integration is added incorrectly.
        """
        os_row = _make_os_row(status="em_andamento")

        with (
            patch("mecaniko.os.routes.OSRepository") as mock_repo_cls,
            patch("mecaniko.os.routes._service") as mock_service_factory,
            patch(
                "mecaniko.os.routes._get_cliente_telefone",
                new=AsyncMock(return_value="11999999999"),
            ),
            patch("mecaniko.os.routes.build_pix_payload", return_value="FAKEPAYLOAD"),
            patch("mecaniko.os.routes.build_pix_qr", return_value="FAKEQR=="),
        ):
            mock_repo_cls.return_value.find_by_id = AsyncMock(return_value=os_row)
            mock_svc = MagicMock()
            mock_svc.concluir = AsyncMock(return_value=None)
            mock_service_factory.return_value = mock_svc

            resp = await client.post(
                f"/api/os/{_OS_ID}/concluir",
                headers={"Authorization": f"Bearer {_PILOT_KEY}"},
            )

        assert resp.status_code == 200, (
            f"Expected 200, got {resp.status_code}: {resp.text}"
        )
