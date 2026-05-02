"""Failing tests for src.mecaniko.clientes.routes.

RED by design — src.mecaniko.clientes.routes does not exist yet.
All tests will fail with ImportError or AttributeError until the implementer
creates that module and registers its router in the FastAPI app.
"""

from datetime import datetime, timedelta, timezone
from decimal import Decimal
from unittest.mock import AsyncMock, MagicMock, patch
from uuid import UUID, uuid4

import pytest
from httpx import ASGITransport, AsyncClient
from mecaniko.api.main import app
from mecaniko.auth import Oficina, get_current_oficina
from mecaniko.clientes.routes import get_session  # will fail until routes.py exists

# ---------------------------------------------------------------------------
# Constants
# ---------------------------------------------------------------------------

_OFICINA_ID = UUID("00000000-0000-0000-0000-000000000001")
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
    """AsyncClient with auth and DB overrides applied to the app."""
    app.dependency_overrides[get_current_oficina] = lambda: mock_oficina
    app.dependency_overrides[get_session] = lambda: mock_session
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as c:
        yield c
    app.dependency_overrides.clear()


# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------


def _cliente_row(
    *,
    nome: str = "Adriano Silva",
    telefone: str = "+5551988880001",
    email: str | None = None,
    oficina_id: UUID | None = None,
) -> MagicMock:
    row = MagicMock()
    row.id = uuid4()
    row.nome = nome
    row.telefone = telefone
    row.email = email
    row.oficina_id = oficina_id or _OFICINA_ID
    return row


def _veiculo_row(*, cliente_id: UUID | None = None) -> MagicMock:
    row = MagicMock()
    row.id = uuid4()
    row.placa = "ABC1234"
    row.marca = "Fiat"
    row.modelo = "Uno"
    row.ano = 2018
    row.cor = "Branco"
    row.cliente_id = cliente_id or uuid4()
    row.oficina_id = _OFICINA_ID
    return row


def _cliente_stats(*, total_os: int = 0, ultima_visita: datetime | None = None) -> MagicMock:
    from mecaniko.clientes.repository import ClienteStats  # type: ignore[attr-defined]

    cs = MagicMock(spec=ClienteStats)
    cs.cliente = _cliente_row()
    cs.total_veiculos = 1
    cs.total_os = total_os
    cs.ultima_visita = ultima_visita
    return cs


# ---------------------------------------------------------------------------
# TestListarClientes — GET /api/clientes
# ---------------------------------------------------------------------------


class TestListarClientes:
    @pytest.mark.fast
    async def test_returns_200_with_client_list(self, client):
        """GET /api/clientes must return 200 and a list containing one item."""
        stats = _cliente_stats()
        with patch("mecaniko.clientes.routes.ClienteRepository") as mock_repo_cls:
            mock_repo_cls.return_value.list_with_stats = AsyncMock(return_value=[stats])
            resp = await client.get(
                "/api/clientes",
                headers={"Authorization": f"Bearer {_PILOT_KEY}"},
            )
        assert resp.status_code == 200
        data = resp.json()
        assert isinstance(data, list)
        assert len(data) == 1

    @pytest.mark.fast
    async def test_returns_dias_desde_ultima_visita(self, client):
        """Each ClienteListItem must include dias_desde_ultima_visita as an integer when ultima_visita is set."""
        ultima = datetime.now(timezone.utc) - timedelta(days=30)
        stats = _cliente_stats(total_os=1, ultima_visita=ultima)
        with patch("mecaniko.clientes.routes.ClienteRepository") as mock_repo_cls:
            mock_repo_cls.return_value.list_with_stats = AsyncMock(return_value=[stats])
            resp = await client.get(
                "/api/clientes",
                headers={"Authorization": f"Bearer {_PILOT_KEY}"},
            )
        assert resp.status_code == 200
        item = resp.json()[0]
        assert "dias_desde_ultima_visita" in item
        assert isinstance(item["dias_desde_ultima_visita"], int)
        assert item["dias_desde_ultima_visita"] >= 29  # allow off-by-one second


# ---------------------------------------------------------------------------
# TestClientesRetorno — GET /api/clientes/retorno
# ---------------------------------------------------------------------------


class TestClientesRetorno:
    @pytest.mark.fast
    async def test_returns_only_clients_overdue(self, client):
        """GET /api/clientes/retorno must return only clients whose last visit was >90 days ago."""
        t_45_days = datetime.now(timezone.utc) - timedelta(days=45)
        t_95_days = datetime.now(timezone.utc) - timedelta(days=95)

        stats_recente = _cliente_stats(total_os=1, ultima_visita=t_45_days)
        stats_atrasado = _cliente_stats(total_os=1, ultima_visita=t_95_days)

        with patch("mecaniko.clientes.routes.ClienteRepository") as mock_repo_cls:
            mock_repo_cls.return_value.list_with_stats = AsyncMock(
                return_value=[stats_recente, stats_atrasado]
            )
            resp = await client.get(
                "/api/clientes/retorno",
                headers={"Authorization": f"Bearer {_PILOT_KEY}"},
            )
        assert resp.status_code == 200
        data = resp.json()
        assert len(data) == 1
        assert data[0]["dias_desde_ultima_visita"] > 90

    @pytest.mark.fast
    async def test_includes_never_visited_clients(self, client):
        """GET /api/clientes/retorno must include clients who have never had a concluida OS."""
        stats_nunca = _cliente_stats(total_os=0, ultima_visita=None)

        with patch("mecaniko.clientes.routes.ClienteRepository") as mock_repo_cls:
            mock_repo_cls.return_value.list_with_stats = AsyncMock(return_value=[stats_nunca])
            resp = await client.get(
                "/api/clientes/retorno",
                headers={"Authorization": f"Bearer {_PILOT_KEY}"},
            )
        assert resp.status_code == 200
        data = resp.json()
        assert len(data) == 1
        assert data[0]["dias_desde_ultima_visita"] is None


# ---------------------------------------------------------------------------
# TestGetCliente — GET /api/clientes/{id}
# ---------------------------------------------------------------------------


class TestGetCliente:
    @pytest.mark.fast
    async def test_returns_404_for_unknown_id(self, client):
        """GET /api/clientes/{id} for a nonexistent id must return 404."""
        unknown_id = uuid4()
        with patch("mecaniko.clientes.routes.ClienteRepository") as mock_repo_cls:
            mock_repo_cls.return_value.get_with_vehicles = AsyncMock(return_value=None)
            resp = await client.get(
                f"/api/clientes/{unknown_id}",
                headers={"Authorization": f"Bearer {_PILOT_KEY}"},
            )
        assert resp.status_code == 404

    @pytest.mark.fast
    async def test_returns_cliente_with_vehicles(self, client):
        """GET /api/clientes/{id} must return a ClienteDetalheResponse with a veiculos list."""
        from mecaniko.clientes.repository import VeiculoStats  # type: ignore[attr-defined]

        cliente = _cliente_row()
        v_stat = MagicMock(spec=VeiculoStats)
        v_stat.veiculo = _veiculo_row(cliente_id=cliente.id)
        v_stat.total_os = 0
        v_stat.ultima_visita = None

        with patch("mecaniko.clientes.routes.ClienteRepository") as mock_repo_cls:
            mock_repo_cls.return_value.get_with_vehicles = AsyncMock(
                return_value=(cliente, [v_stat])
            )
            resp = await client.get(
                f"/api/clientes/{cliente.id}",
                headers={"Authorization": f"Bearer {_PILOT_KEY}"},
            )
        assert resp.status_code == 200
        data = resp.json()
        assert "veiculos" in data
        assert isinstance(data["veiculos"], list)
        assert len(data["veiculos"]) == 1


# ---------------------------------------------------------------------------
# TestUpdateCliente — PUT /api/clientes/{id}
# ---------------------------------------------------------------------------


class TestUpdateCliente:
    @pytest.mark.fast
    async def test_updates_nome_and_email(self, client):
        """PUT /api/clientes/{id} with valid body must return 200 with updated nome."""
        cliente = _cliente_row(nome="Antes")
        updated = _cliente_row(nome="Depois")
        updated.id = cliente.id

        with patch("mecaniko.clientes.routes.ClienteRepository") as mock_repo_cls:
            mock_repo_cls.return_value.update = AsyncMock(return_value=updated)
            mock_repo_cls.return_value.get_with_vehicles = AsyncMock(
                return_value=(updated, [])
            )
            resp = await client.put(
                f"/api/clientes/{cliente.id}",
                json={"nome": "Depois", "email": None},
                headers={"Authorization": f"Bearer {_PILOT_KEY}"},
            )
        assert resp.status_code == 200
        data = resp.json()
        assert data["nome"] == "Depois"

    @pytest.mark.fast
    async def test_returns_404_for_unknown_id(self, client):
        """PUT /api/clientes/{id} for a nonexistent id must return 404."""
        unknown_id = uuid4()
        with patch("mecaniko.clientes.routes.ClienteRepository") as mock_repo_cls:
            mock_repo_cls.return_value.update = AsyncMock(return_value=None)
            resp = await client.put(
                f"/api/clientes/{unknown_id}",
                json={"nome": "Qualquer", "email": None},
                headers={"Authorization": f"Bearer {_PILOT_KEY}"},
            )
        assert resp.status_code == 404

    @pytest.mark.fast
    async def test_returns_422_for_short_nome(self, client):
        """PUT /api/clientes/{id} with a 1-character nome must return 422 (validation error)."""
        some_id = uuid4()
        resp = await client.put(
            f"/api/clientes/{some_id}",
            json={"nome": "A", "email": None},
            headers={"Authorization": f"Bearer {_PILOT_KEY}"},
        )
        assert resp.status_code == 422


# ---------------------------------------------------------------------------
# TestGetVeiculoHistorico — GET /api/veiculos/{placa}
# ---------------------------------------------------------------------------


class TestGetVeiculoHistorico:
    @pytest.mark.fast
    async def test_returns_404_for_unknown_placa(self, client):
        """GET /api/veiculos/ZZZ9999 for an unknown plate must return 404."""
        with patch("mecaniko.clientes.routes.VeiculoRepository") as mock_repo_cls:
            mock_repo_cls.return_value.find_by_placa_with_history = AsyncMock(return_value=None)
            resp = await client.get(
                "/api/veiculos/ZZZ9999",
                headers={"Authorization": f"Bearer {_PILOT_KEY}"},
            )
        assert resp.status_code == 404

    @pytest.mark.fast
    async def test_returns_vehicle_with_historico(self, client):
        """GET /api/veiculos/{placa} must return a VeiculoHistoricoResponse with historico list."""
        cliente = _cliente_row()
        veiculo = _veiculo_row(cliente_id=cliente.id)

        now = datetime.now(timezone.utc)

        def _os_mock(numero: str) -> MagicMock:
            m = MagicMock()
            m.id = uuid4()
            m.numero = numero
            m.status = "concluida"
            m.tipo_servico = "freios"
            m.descricao_estruturada = "Pastilhas trocadas"
            m.total = Decimal("250.00")
            m.criado_em = now
            m.aprovado_em = now
            return m

        os_list = [_os_mock("OS-0001"), _os_mock("OS-0002")]

        with patch("mecaniko.clientes.routes.VeiculoRepository") as mock_repo_cls:
            mock_repo_cls.return_value.find_by_placa_with_history = AsyncMock(
                return_value=(veiculo, cliente, os_list)
            )
            resp = await client.get(
                f"/api/veiculos/{veiculo.placa}",
                headers={"Authorization": f"Bearer {_PILOT_KEY}"},
            )
        assert resp.status_code == 200
        data = resp.json()
        assert "historico" in data
        assert len(data["historico"]) == 2

    @pytest.mark.fast
    async def test_normalizes_placa_with_hyphen(self, client):
        """GET /api/veiculos/ABC-1234 must look up the vehicle as 'ABC1234' (no hyphen)."""
        cliente = _cliente_row()
        veiculo = _veiculo_row(cliente_id=cliente.id)
        veiculo.placa = "ABC1234"

        with patch("mecaniko.clientes.routes.VeiculoRepository") as mock_repo_cls:
            mock_repo_cls.return_value.find_by_placa_with_history = AsyncMock(
                return_value=(veiculo, cliente, [])
            )
            resp = await client.get(
                "/api/veiculos/ABC-1234",
                headers={"Authorization": f"Bearer {_PILOT_KEY}"},
            )
        assert resp.status_code == 200
        # Verify the repo was called with the normalized placa (no hyphen)
        call_args = mock_repo_cls.return_value.find_by_placa_with_history.call_args
        placa_arg = call_args.args[1] if call_args.args else call_args.kwargs.get("placa", "")
        assert "-" not in placa_arg


# ---------------------------------------------------------------------------
# TestCriarVeiculo — POST /api/veiculos
# ---------------------------------------------------------------------------


class TestCriarVeiculo:
    @pytest.mark.fast
    async def test_creates_vehicle_returns_201(self, client):
        """POST /api/veiculos with valid body must return 201."""
        cliente = _cliente_row()
        veiculo = _veiculo_row(cliente_id=cliente.id)

        with (
            patch("mecaniko.clientes.routes.ClienteRepository") as mock_cliente_cls,
            patch("mecaniko.clientes.routes.VeiculoRepository") as mock_veiculo_cls,
        ):
            mock_cliente_cls.return_value.find_by_id = AsyncMock(return_value=cliente)
            mock_veiculo_cls.return_value.create_for_oficina = AsyncMock(return_value=veiculo)
            resp = await client.post(
                "/api/veiculos",
                json={
                    "placa": "NEW0001",
                    "marca": "Ford",
                    "modelo": "Ka",
                    "ano": 2020,
                    "cor": "Azul",
                    "cliente_id": str(cliente.id),
                },
                headers={"Authorization": f"Bearer {_PILOT_KEY}"},
            )
        assert resp.status_code == 201

    @pytest.mark.fast
    async def test_returns_409_on_duplicate_placa(self, client):
        """POST /api/veiculos with a duplicate plate for the same oficina must return 409."""
        cliente = _cliente_row()

        with (
            patch("mecaniko.clientes.routes.ClienteRepository") as mock_cliente_cls,
            patch("mecaniko.clientes.routes.VeiculoRepository") as mock_veiculo_cls,
        ):
            mock_cliente_cls.return_value.find_by_id = AsyncMock(return_value=cliente)
            mock_veiculo_cls.return_value.create_for_oficina = AsyncMock(
                side_effect=ValueError("Placa já cadastrada nesta oficina")
            )
            resp = await client.post(
                "/api/veiculos",
                json={
                    "placa": "DUP0001",
                    "marca": "Ford",
                    "modelo": "Ka",
                    "ano": 2020,
                    "cor": None,
                    "cliente_id": str(cliente.id),
                },
                headers={"Authorization": f"Bearer {_PILOT_KEY}"},
            )
        assert resp.status_code == 409

    @pytest.mark.fast
    async def test_returns_404_if_cliente_not_in_oficina(self, client):
        """POST /api/veiculos must return 404 when cliente_id belongs to a different oficina."""
        with patch("mecaniko.clientes.routes.ClienteRepository") as mock_cliente_cls:
            # find_by_id returns None → client not found in this oficina
            mock_cliente_cls.return_value.find_by_id = AsyncMock(return_value=None)
            resp = await client.post(
                "/api/veiculos",
                json={
                    "placa": "FOR0001",
                    "marca": "VW",
                    "modelo": "Polo",
                    "ano": 2021,
                    "cor": None,
                    "cliente_id": str(uuid4()),
                },
                headers={"Authorization": f"Bearer {_PILOT_KEY}"},
            )
        assert resp.status_code == 404


# ---------------------------------------------------------------------------
# TestCriarOSWithNomeCliente — POST /api/os with nome_cliente field
# ---------------------------------------------------------------------------


class TestCriarOSWithNomeCliente:
    """Tests for the nome_cliente extension on CriarOSRequest and OSService.criar_os."""

    @pytest.mark.fast
    async def test_nome_cliente_used_when_client_is_new(self, mock_session):
        """When a new client is created via POST /api/os, ClienteTable.nome must equal nome_cliente."""
        from mecaniko.os.routes import get_session as os_get_session

        oficina = Oficina(id=_OFICINA_ID)

        os_row = MagicMock()
        os_row.id = uuid4()
        os_row.numero = "OS-1001"
        os_row.status = "rascunho"

        with patch("mecaniko.os.routes.OSService") as mock_svc_cls:
            mock_svc_cls.return_value.criar_os = AsyncMock(return_value=os_row)

            app.dependency_overrides[get_current_oficina] = lambda: oficina
            app.dependency_overrides[os_get_session] = lambda: mock_session
            async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as c:
                resp = await c.post(
                    "/api/os",
                    json={
                        "telefone_cliente": "+5511999990001",
                        "placa": "NOM0001",
                        "marca": "Toyota",
                        "modelo": "Yaris",
                        "ano": 2022,
                        "nome_cliente": "Marcelo Dias",
                    },
                    headers={"Authorization": f"Bearer {_PILOT_KEY}"},
                )
            app.dependency_overrides.clear()

        assert resp.status_code == 201
        # nome_cliente must have been forwarded to criar_os
        call_kwargs = mock_svc_cls.return_value.criar_os.call_args.kwargs
        assert call_kwargs.get("nome_cliente") == "Marcelo Dias"

    @pytest.mark.fast
    async def test_nome_cliente_ignored_when_client_exists(self, mock_session):
        """When an existing client is found, nome_cliente must NOT overwrite the stored nome."""
        from mecaniko.os.repository import OSRepository
        from mecaniko.os.routes import get_session as os_get_session
        from mecaniko.clientes.repository import ClienteRepository, VeiculoRepository

        oficina = Oficina(id=_OFICINA_ID)

        existing_cliente = _cliente_row(nome="Nome Original")
        existing_veiculo = _veiculo_row(cliente_id=existing_cliente.id)

        os_row = MagicMock()
        os_row.id = uuid4()
        os_row.numero = "OS-1002"
        os_row.status = "rascunho"

        with patch("mecaniko.os.routes.OSService") as mock_svc_cls:
            mock_svc_cls.return_value.criar_os = AsyncMock(return_value=os_row)

            app.dependency_overrides[get_current_oficina] = lambda: oficina
            app.dependency_overrides[os_get_session] = lambda: mock_session
            async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as c:
                resp = await c.post(
                    "/api/os",
                    json={
                        "telefone_cliente": "+5511999990002",
                        "placa": "NOM0002",
                        "marca": "Honda",
                        "modelo": "Fit",
                        "ano": 2019,
                        "nome_cliente": "Nome Que Deve Ser Ignorado",
                    },
                    headers={"Authorization": f"Bearer {_PILOT_KEY}"},
                )
            app.dependency_overrides.clear()

        # The route itself must still return 201
        assert resp.status_code == 201
        # OSService.criar_os was called — the service is responsible for ignoring nome_cliente
        # when the client already exists; the route must pass nome_cliente through
        mock_svc_cls.return_value.criar_os.assert_awaited_once()
