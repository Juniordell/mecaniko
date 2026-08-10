"""Failing tests for src.mecaniko.os.routes.

RED by design — src.mecaniko.os.routes does not exist yet.
All DB and service calls are mocked — no real I/O occurs.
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

# ---------------------------------------------------------------------------
# Constants
# ---------------------------------------------------------------------------

_OFICINA_ID = UUID("00000000-0000-0000-0000-000000000001")
_OS_ID = uuid4()
_TOKEN = uuid4()
_PILOT_KEY = "pilot-secret-key"


# ---------------------------------------------------------------------------
# Fixtures
# ---------------------------------------------------------------------------


@pytest.fixture
def mock_session():
    return AsyncMock()


@pytest.fixture
def mock_oficina():
    return Oficina(id=_OFICINA_ID)


@pytest.fixture
async def client(mock_session, mock_oficina):
    """AsyncClient with auth and DB overrides."""
    app.dependency_overrides[get_current_oficina] = lambda: mock_oficina
    app.dependency_overrides[get_session] = lambda: mock_session
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as c:
        yield c
    app.dependency_overrides.clear()


def _os_row(*, status: str = "rascunho", itens=None, token: UUID | None = None) -> MagicMock:
    row = MagicMock()
    row.id = _OS_ID
    row.numero = "OS-0001"
    row.status = status
    row.fotos = []
    row.itens = itens if itens is not None else []
    row.token_aprovacao = token or _TOKEN
    row.token_expira_em = datetime(2026, 12, 31, tzinfo=timezone.utc)
    row.aprovado_em = datetime(2026, 5, 1, tzinfo=timezone.utc)
    row.total = Decimal("350.00")
    row.descricao_estruturada = "Pastilhas desgastadas"
    row.tipo_servico = "freios"
    row.veiculo_id = uuid4()
    return row


# ---------------------------------------------------------------------------
# POST /api/os
# ---------------------------------------------------------------------------


class TestCriarOS:
    @pytest.mark.fast
    async def test_criar_os_returns_201(self, client, mock_session):
        """POST /api/os with valid body must return 201 with id, numero, status."""
        row = _os_row()
        with patch("mecaniko.os.routes.OSService") as mock_svc_cls:
            mock_svc_cls.return_value.criar_os = AsyncMock(return_value=row)
            resp = await client.post(
                "/api/os",
                json={
                    "telefone_cliente": "+5511999999999",
                    "placa": "ABC1234",
                    "marca": "Fiat",
                    "modelo": "Uno",
                    "ano": 2010,
                },
                headers={"Authorization": f"Bearer {_PILOT_KEY}"},
            )
        assert resp.status_code == 201
        data = resp.json()
        assert data["numero"] == "OS-0001"
        assert data["status"] == "rascunho"
        assert "id" in data

    @pytest.mark.fast
    async def test_criar_os_requires_auth(self, mock_session):
        """POST /api/os without auth header must return 403 or 401."""
        async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as c:
            resp = await c.post(
                "/api/os",
                json={
                    "telefone_cliente": "+5511999999999",
                    "placa": "ABC1234",
                    "marca": "Fiat",
                    "modelo": "Uno",
                    "ano": 2010,
                },
            )
        assert resp.status_code in (401, 403)


# ---------------------------------------------------------------------------
# POST /api/os/{id}/fotos
# ---------------------------------------------------------------------------


class TestUploadFoto:
    @pytest.mark.fast
    async def test_upload_foto_returns_200(self, client):
        """POST /api/os/{id}/fotos with a file must return 200 with foto_url and total_fotos."""
        row = _os_row()
        row.fotos = ["os/abc/fotos/foto.jpg"]
        with (
            patch("mecaniko.os.routes.make_storage") as mock_storage_factory,
            patch("mecaniko.os.routes.OSRepository") as mock_repo_cls,
        ):
            mock_storage_factory.return_value.save.return_value = "/uploads/os/abc/fotos/foto.jpg"
            # Tenant gate (find_by_id) must return the OS so the handler proceeds.
            mock_repo_cls.return_value.find_by_id = AsyncMock(return_value=row)
            mock_repo_cls.return_value.add_foto = AsyncMock(return_value=row)

            resp = await client.post(
                f"/api/os/{_OS_ID}/fotos",
                files={"file": ("foto.jpg", b"\xff\xd8\xff\xe0" + b"\x00" * 16, "image/jpeg")},
                headers={"Authorization": f"Bearer {_PILOT_KEY}"},
            )
        assert resp.status_code == 200
        data = resp.json()
        assert "foto_url" in data
        assert "total_fotos" in data
        assert data["total_fotos"] == 1

    @pytest.mark.fast
    async def test_upload_foto_rejects_non_image_bytes(self, client):
        """A valid image content-type but non-image bytes (e.g. an HTML/SVG
        polyglot) must be rejected — magic-byte check, L-1."""
        row = _os_row()
        with (
            patch("mecaniko.os.routes.make_storage") as mock_storage_factory,
            patch("mecaniko.os.routes.OSRepository") as mock_repo_cls,
        ):
            mock_storage_factory.return_value.save.return_value = "/uploads/x"
            mock_repo_cls.return_value.find_by_id = AsyncMock(return_value=row)
            mock_repo_cls.return_value.add_foto = AsyncMock(return_value=row)

            resp = await client.post(
                f"/api/os/{_OS_ID}/fotos",
                files={"file": ("x.jpg", b"<svg onload=alert(1)>", "image/jpeg")},
                headers={"Authorization": f"Bearer {_PILOT_KEY}"},
            )
        assert resp.status_code == 400
        mock_storage_factory.return_value.save.assert_not_called()


# ---------------------------------------------------------------------------
# POST /api/os/{id}/enviar-aprovacao
# ---------------------------------------------------------------------------


class TestEnviarAprovacao:
    @pytest.mark.fast
    async def test_enviar_aprovacao_returns_200(self, client):
        """POST /api/os/{id}/enviar-aprovacao must return 200 with token and link."""
        row = _os_row(status="rascunho", itens=[MagicMock()])
        updated_row = _os_row(status="aguardando_aprovacao")

        with (
            patch("mecaniko.os.routes.OSRepository") as mock_repo_cls,
            patch("mecaniko.os.routes.OSService") as mock_svc_cls,
            patch("mecaniko.os.routes.ClienteRepository"),
            patch("mecaniko.os.routes.VeiculoRepository"),
        ):
            mock_repo_cls.return_value.find_by_id = AsyncMock(side_effect=[row, updated_row])
            mock_svc_cls.return_value.enviar_aprovacao = AsyncMock(return_value=None)

            resp = await client.post(
                f"/api/os/{_OS_ID}/enviar-aprovacao",
                headers={"Authorization": f"Bearer {_PILOT_KEY}"},
            )
        assert resp.status_code == 200
        data = resp.json()
        assert "token" in data
        assert "link" in data
        assert "expira_em" in data

    @pytest.mark.fast
    async def test_enviar_aprovacao_returns_404_if_os_not_found(self, client):
        """POST /api/os/{id}/enviar-aprovacao when OS not found must return 404."""
        with patch("mecaniko.os.routes.OSRepository") as mock_repo_cls:
            mock_repo_cls.return_value.find_by_id = AsyncMock(return_value=None)
            resp = await client.post(
                f"/api/os/{_OS_ID}/enviar-aprovacao",
                headers={"Authorization": f"Bearer {_PILOT_KEY}"},
            )
        assert resp.status_code == 404


# ---------------------------------------------------------------------------
# GET /api/aprovacao/{token}
# ---------------------------------------------------------------------------


class TestGetAprovacao:
    @pytest.mark.fast
    async def test_get_aprovacao_returns_200(self):
        """GET /api/aprovacao/{token} must return 200 — no auth required."""
        row = _os_row(status="aguardando_aprovacao", itens=[])

        with patch("mecaniko.os.routes.OSRepository") as mock_repo_cls:
            mock_repo_cls.return_value.find_by_token = AsyncMock(return_value=row)

            app.dependency_overrides[get_session] = lambda: AsyncMock()
            async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as c:
                resp = await c.get(f"/api/aprovacao/{_TOKEN}")
            app.dependency_overrides.clear()

        assert resp.status_code == 200

    @pytest.mark.fast
    async def test_get_aprovacao_returns_404_if_token_not_found(self):
        """GET /api/aprovacao/{token} when token not found must return 404."""
        with patch("mecaniko.os.routes.OSRepository") as mock_repo_cls:
            mock_repo_cls.return_value.find_by_token = AsyncMock(return_value=None)

            app.dependency_overrides[get_session] = lambda: AsyncMock()
            async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as c:
                resp = await c.get(f"/api/aprovacao/{_TOKEN}")
            app.dependency_overrides.clear()

        assert resp.status_code == 404


# ---------------------------------------------------------------------------
# POST /api/aprovacao/{token}
# ---------------------------------------------------------------------------


class TestPostAprovacao:
    @pytest.mark.fast
    async def test_submit_aprovacao_returns_200(self):
        """POST /api/aprovacao/{token} with valid body must return 200 with status aprovada."""
        row = _os_row(status="aguardando_aprovacao")
        item_id = uuid4()

        with (
            patch("mecaniko.os.routes.OSRepository") as mock_repo_cls,
            patch("mecaniko.os.routes.OSService") as mock_svc_cls,
            patch("mecaniko.os.routes.ClienteRepository"),
            patch("mecaniko.os.routes.VeiculoRepository"),
        ):
            mock_repo_cls.return_value.find_by_token = AsyncMock(return_value=row)
            mock_svc_cls.return_value.registrar_aprovacao = AsyncMock(return_value=None)

            app.dependency_overrides[get_session] = lambda: AsyncMock()
            async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as c:
                resp = await c.post(
                    f"/api/aprovacao/{_TOKEN}",
                    json={
                        "itens_aprovados": [str(item_id)],
                        "assinatura_digital": "João Silva",
                    },
                )
            app.dependency_overrides.clear()

        assert resp.status_code == 200
        data = resp.json()
        assert data["status"] == "aprovada"


# ---------------------------------------------------------------------------
# POST /api/os/{id}/iniciar  (Module 5 — new tests, RED phase)
# ---------------------------------------------------------------------------


class TestIniciarOS:
    """Tests for POST /api/os/{id}/iniciar — endpoint does not exist yet."""

    @pytest.mark.fast
    async def test_iniciar_aprovada_returns_200_em_andamento(self, client):
        """POST /api/os/{id}/iniciar with an OS in 'aprovada' must return 200 em_andamento."""
        row = _os_row(status="aprovada")

        with (
            patch("mecaniko.os.routes.OSRepository") as mock_repo_cls,
            patch("mecaniko.os.routes.OSService") as mock_svc_cls,
            patch("mecaniko.os.routes.ClienteRepository"),
            patch("mecaniko.os.routes.VeiculoRepository"),
        ):
            mock_repo_cls.return_value.find_by_id = AsyncMock(return_value=row)
            mock_svc_cls.return_value.iniciar = AsyncMock(return_value=None)

            resp = await client.post(
                f"/api/os/{_OS_ID}/iniciar",
                headers={"Authorization": f"Bearer {_PILOT_KEY}"},
            )

        assert resp.status_code == 200
        data = resp.json()
        assert data["status"] == "em_andamento"

    @pytest.mark.fast
    async def test_iniciar_wrong_status_returns_422(self, client):
        """POST /api/os/{id}/iniciar with OS in 'rascunho' must return 422."""
        row = _os_row(status="rascunho")

        with (
            patch("mecaniko.os.routes.OSRepository") as mock_repo_cls,
            patch("mecaniko.os.routes.OSService") as mock_svc_cls,
            patch("mecaniko.os.routes.ClienteRepository"),
            patch("mecaniko.os.routes.VeiculoRepository"),
        ):
            mock_repo_cls.return_value.find_by_id = AsyncMock(return_value=row)
            mock_svc_cls.return_value.iniciar = AsyncMock(
                side_effect=ValueError("OS deve estar em aprovada")
            )

            resp = await client.post(
                f"/api/os/{_OS_ID}/iniciar",
                headers={"Authorization": f"Bearer {_PILOT_KEY}"},
            )

        assert resp.status_code == 422


# ---------------------------------------------------------------------------
# POST /api/os/{id}/concluir  (Module 5 — new tests, RED phase)
# ---------------------------------------------------------------------------


class TestConcluirOS:
    """Tests for POST /api/os/{id}/concluir — endpoint does not exist yet."""

    @pytest.mark.fast
    async def test_concluir_em_andamento_returns_200_with_lembretes(self, client):
        """POST /os/{id}/concluir with 'em_andamento' must return 200 and lembretes_agendados=3."""
        row = _os_row(status="em_andamento")

        with (
            patch("mecaniko.os.routes.OSRepository") as mock_repo_cls,
            patch("mecaniko.os.routes.OSService") as mock_svc_cls,
            patch("mecaniko.os.routes.ClienteRepository"),
            patch("mecaniko.os.routes.VeiculoRepository"),
        ):
            mock_repo_cls.return_value.find_by_id = AsyncMock(return_value=row)
            mock_svc_cls.return_value.concluir = AsyncMock(return_value=None)

            resp = await client.post(
                f"/api/os/{_OS_ID}/concluir",
                headers={"Authorization": f"Bearer {_PILOT_KEY}"},
            )

        assert resp.status_code == 200
        data = resp.json()
        assert data["status"] == "concluida"
        assert data["lembretes_agendados"] == 3


# ---------------------------------------------------------------------------
# POST /api/os/{id}/pagar  (Module 5 — new tests, RED phase)
# ---------------------------------------------------------------------------


class TestPagarOS:
    """Tests for POST /api/os/{id}/pagar — endpoint does not exist yet."""

    @pytest.mark.fast
    async def test_pagar_concluida_returns_200_pago(self, client):
        """POST /api/os/{id}/pagar with a 'concluida' OS must return 200 with status 'pago'."""
        row = _os_row(status="concluida")

        with (
            patch("mecaniko.os.routes.OSRepository") as mock_repo_cls,
            patch("mecaniko.os.routes.OSService") as mock_svc_cls,
            patch("mecaniko.os.routes.ClienteRepository"),
            patch("mecaniko.os.routes.VeiculoRepository"),
        ):
            mock_repo_cls.return_value.find_by_id = AsyncMock(return_value=row)
            mock_svc_cls.return_value.pagar = AsyncMock(return_value=None)

            resp = await client.post(
                f"/api/os/{_OS_ID}/pagar",
                headers={"Authorization": f"Bearer {_PILOT_KEY}"},
            )

        assert resp.status_code == 200
        data = resp.json()
        assert data["status"] == "pago"

    @pytest.mark.fast
    async def test_pagar_wrong_status_returns_422(self, client):
        """POST /api/os/{id}/pagar with an 'em_andamento' OS must return 422."""
        row = _os_row(status="em_andamento")

        with (
            patch("mecaniko.os.routes.OSRepository") as mock_repo_cls,
            patch("mecaniko.os.routes.OSService") as mock_svc_cls,
            patch("mecaniko.os.routes.ClienteRepository"),
            patch("mecaniko.os.routes.VeiculoRepository"),
        ):
            mock_repo_cls.return_value.find_by_id = AsyncMock(return_value=row)
            mock_svc_cls.return_value.pagar = AsyncMock(
                side_effect=ValueError("OS deve estar em concluida")
            )

            resp = await client.post(
                f"/api/os/{_OS_ID}/pagar",
                headers={"Authorization": f"Bearer {_PILOT_KEY}"},
            )

        assert resp.status_code == 422


# ---------------------------------------------------------------------------
# POST /api/os/{id}/cancelar  (Module 11 — cancel/delete OS)
# ---------------------------------------------------------------------------


class TestCancelarOS:
    """Tests for POST /api/os/{id}/cancelar — soft-delete via status=cancelada."""

    @pytest.mark.fast
    async def test_cancelar_rascunho_returns_200_cancelada(self, client):
        row = _os_row(status="rascunho")
        row.oficina_id = _OFICINA_ID

        with (
            patch("mecaniko.os.routes.OSRepository") as mock_repo_cls,
            patch("mecaniko.os.routes.OSService") as mock_svc_cls,
            patch("mecaniko.os.routes.ClienteRepository"),
            patch("mecaniko.os.routes.VeiculoRepository"),
        ):
            mock_repo_cls.return_value.find_by_id = AsyncMock(return_value=row)
            mock_svc_cls.return_value.cancelar = AsyncMock(return_value=None)

            resp = await client.post(
                f"/api/os/{_OS_ID}/cancelar",
                headers={"Authorization": f"Bearer {_PILOT_KEY}"},
            )

        assert resp.status_code == 200
        assert resp.json()["status"] == "cancelada"

    @pytest.mark.fast
    async def test_cancelar_pago_returns_422(self, client):
        row = _os_row(status="pago")
        row.oficina_id = _OFICINA_ID

        with (
            patch("mecaniko.os.routes.OSRepository") as mock_repo_cls,
            patch("mecaniko.os.routes.OSService") as mock_svc_cls,
            patch("mecaniko.os.routes.ClienteRepository"),
            patch("mecaniko.os.routes.VeiculoRepository"),
        ):
            mock_repo_cls.return_value.find_by_id = AsyncMock(return_value=row)
            mock_svc_cls.return_value.cancelar = AsyncMock(
                side_effect=ValueError("OS paga não pode ser cancelada")
            )

            resp = await client.post(
                f"/api/os/{_OS_ID}/cancelar",
                headers={"Authorization": f"Bearer {_PILOT_KEY}"},
            )

        assert resp.status_code == 422

    @pytest.mark.fast
    async def test_cancelar_nonexistent_returns_404(self, client):
        with (
            patch("mecaniko.os.routes.OSRepository") as mock_repo_cls,
            patch("mecaniko.os.routes.OSService"),
            patch("mecaniko.os.routes.ClienteRepository"),
            patch("mecaniko.os.routes.VeiculoRepository"),
        ):
            mock_repo_cls.return_value.find_by_id = AsyncMock(return_value=None)

            resp = await client.post(
                f"/api/os/{_OS_ID}/cancelar",
                headers={"Authorization": f"Bearer {_PILOT_KEY}"},
            )

        assert resp.status_code == 404
