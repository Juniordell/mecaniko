"""Failing tests for mecaniko.dashboard.routes.

RED by design — mecaniko.dashboard.routes does not exist yet.
All tests will fail with ImportError until the implementer creates the
dashboard router and registers it in mecaniko.api.main.

Pattern mirrors tests/clientes/test_routes.py:
  - AsyncClient with ASGITransport
  - app.dependency_overrides for auth (get_current_oficina) and DB (get_session)
  - DashboardRepository patched to return controlled DashboardData fixtures
"""

from datetime import datetime, timezone
from decimal import Decimal
from unittest.mock import AsyncMock, patch
from uuid import UUID, uuid4

import pytest
from httpx import ASGITransport, AsyncClient
from mecaniko.api.main import app
from mecaniko.auth import Oficina, get_current_oficina

# These imports will raise ImportError until production code exists.
from mecaniko.dashboard.repository import DashboardData
from mecaniko.dashboard.routes import get_session  # will fail until routes.py exists

# ---------------------------------------------------------------------------
# Constants
# ---------------------------------------------------------------------------

_OFICINA_ID = UUID("00000000-0000-0000-0000-000000000001")
_PILOT_KEY = "pilot-secret-key"

# ---------------------------------------------------------------------------
# Controlled DashboardData fixture
# ---------------------------------------------------------------------------


def _dashboard_data(
    *,
    faturamento_mes: Decimal = Decimal("300.00"),
    faturamento_mes_anterior: Decimal = Decimal("200.00"),
    total_mao_obra_mes: Decimal = Decimal("180.00"),
    total_pecas_mes: Decimal = Decimal("120.00"),
    os_count_pago_mes: int = 2,
    os_abertas: int = 3,
    os_rascunho: int = 1,
    os_em_andamento: int = 1,
    os_aguardando: int = 1,
    os_concluidas_mes: int = 2,
    top_clientes: list | None = None,
    servicos_mes: list | None = None,
    faturamento_por_dia: list | None = None,
    proximos_retornos: list | None = None,
) -> DashboardData:
    now = datetime.now(timezone.utc)
    periodo_inicio = datetime(now.year, now.month, 1, 0, 0, 0, tzinfo=timezone.utc)
    if top_clientes is None:
        top_clientes = [
            (uuid4(), "Cliente Alpha", Decimal("500.00"), 2),
        ]
    if servicos_mes is None:
        servicos_mes = [("motor", 3, Decimal("180.00")), (None, 1, Decimal("120.00"))]
    if faturamento_por_dia is None:
        faturamento_por_dia = []
    if proximos_retornos is None:
        proximos_retornos = []
    return DashboardData(
        faturamento_mes=faturamento_mes,
        faturamento_mes_anterior=faturamento_mes_anterior,
        total_mao_obra_mes=total_mao_obra_mes,
        total_pecas_mes=total_pecas_mes,
        os_count_pago_mes=os_count_pago_mes,
        os_abertas=os_abertas,
        os_rascunho=os_rascunho,
        os_em_andamento=os_em_andamento,
        os_aguardando=os_aguardando,
        os_concluidas_mes=os_concluidas_mes,
        top_clientes=top_clientes,
        servicos_mes=servicos_mes,
        faturamento_por_dia=faturamento_por_dia,
        proximos_retornos=proximos_retornos,
        periodo_inicio=periodo_inicio,
        periodo_fim=now,
    )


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
# TestGetDashboard
# ---------------------------------------------------------------------------


class TestGetDashboard:
    """GET /api/dashboard — route contract."""

    @pytest.mark.fast
    async def test_get_dashboard_returns_200(self, client):
        """Happy path: valid auth + mocked repository must return HTTP 200."""
        data = _dashboard_data()
        with patch("mecaniko.dashboard.routes.DashboardRepository") as mock_repo_cls:
            mock_repo_cls.return_value.get_dashboard = AsyncMock(return_value=data)
            resp = await client.get(
                "/api/dashboard",
                headers={"Authorization": f"Bearer {_PILOT_KEY}"},
            )
        assert resp.status_code == 200

    @pytest.mark.fast
    async def test_get_dashboard_response_shape(self, client):
        """Response JSON must contain all required DashboardResponse fields."""
        data = _dashboard_data()
        with patch("mecaniko.dashboard.routes.DashboardRepository") as mock_repo_cls:
            mock_repo_cls.return_value.get_dashboard = AsyncMock(return_value=data)
            resp = await client.get(
                "/api/dashboard",
                headers={"Authorization": f"Bearer {_PILOT_KEY}"},
            )
        assert resp.status_code == 200
        body = resp.json()
        required_keys = {
            "faturamento_mes",
            "faturamento_mes_anterior",
            "ticket_medio",
            "total_mao_obra_mes",
            "total_pecas_mes",
            "os_abertas",
            "os_em_andamento",
            "os_concluidas_mes",
            "top_clientes",
            "servicos_mes",
            "periodo_inicio",
            "periodo_fim",
        }
        for key in required_keys:
            assert key in body, f"Missing key in response: {key}"

    @pytest.mark.fast
    async def test_get_dashboard_ticket_medio_zero_when_no_paid_os(self, client):
        """When os_count_pago_mes=0, the route must return ticket_medio=0.00."""
        data = _dashboard_data(
            faturamento_mes=Decimal("0.00"),
            os_count_pago_mes=0,
        )
        with patch("mecaniko.dashboard.routes.DashboardRepository") as mock_repo_cls:
            mock_repo_cls.return_value.get_dashboard = AsyncMock(return_value=data)
            resp = await client.get(
                "/api/dashboard",
                headers={"Authorization": f"Bearer {_PILOT_KEY}"},
            )
        assert resp.status_code == 200
        body = resp.json()
        # ticket_medio must be 0.00 or serialisable representation of zero
        ticket = Decimal(str(body["ticket_medio"]))
        assert ticket == Decimal("0.00")

    @pytest.mark.fast
    async def test_get_dashboard_sem_categoria_mapping(self, client):
        """NULL tipo_servico in DashboardData.servicos_mes must appear as 'sem_categoria' in
        response."""
        # servicos_mes has a raw None entry — route must map it
        data = _dashboard_data(
            servicos_mes=[(None, 1, Decimal("0.00")), ("freios", 2, Decimal("400.00"))],
        )
        with patch("mecaniko.dashboard.routes.DashboardRepository") as mock_repo_cls:
            mock_repo_cls.return_value.get_dashboard = AsyncMock(return_value=data)
            resp = await client.get(
                "/api/dashboard",
                headers={"Authorization": f"Bearer {_PILOT_KEY}"},
            )
        assert resp.status_code == 200
        body = resp.json()
        servicos = body["servicos_mes"]
        tipo_names = [item["tipo_servico"] for item in servicos]
        assert "sem_categoria" in tipo_names, (
            f"Expected 'sem_categoria' in servicos_mes, got: {tipo_names}"
        )

    @pytest.mark.fast
    async def test_get_dashboard_requires_auth(self, mock_session):
        """Request without a Bearer token must be rejected (401 or 403)."""
        # Use a fresh client without the auth override so FastAPI enforces auth.
        app.dependency_overrides[get_session] = lambda: mock_session
        try:
            async with AsyncClient(
                transport=ASGITransport(app=app), base_url="http://test"
            ) as c:
                resp = await c.get("/api/dashboard")
            assert resp.status_code in (401, 403)
        finally:
            app.dependency_overrides.clear()


# ---------------------------------------------------------------------------
# TestDashboardTaxaRetorno — FR-07
# ---------------------------------------------------------------------------


class TestDashboardTaxaRetorno:
    """GET /api/dashboard must expose taxa_retorno in the response payload.

    RED: DashboardResponse has no taxa_retorno field yet, and DashboardData
    doesn't carry it either — the test will fail with KeyError on the JSON
    assertion until both models are updated.
    """

    @pytest.mark.fast
    async def test_dashboard_response_includes_taxa_retorno(self, client):
        """taxa_retorno from DashboardData must be forwarded as a string in the JSON response."""
        from unittest.mock import MagicMock

        mock_data = MagicMock()
        # Attach taxa_retorno so the route can read it alongside the other fields
        mock_data.faturamento_mes = Decimal("0.00")
        mock_data.faturamento_mes_anterior = Decimal("0.00")
        mock_data.total_mao_obra_mes = Decimal("0.00")
        mock_data.total_pecas_mes = Decimal("0.00")
        mock_data.os_count_pago_mes = 0
        mock_data.os_abertas = 0
        mock_data.os_em_andamento = 0
        mock_data.os_concluidas_mes = 0
        mock_data.top_clientes = []
        mock_data.servicos_mes = []
        mock_data.periodo_inicio = datetime(2026, 5, 1, 0, 0, 0, tzinfo=timezone.utc)
        mock_data.periodo_fim = datetime(2026, 5, 2, 12, 0, 0, tzinfo=timezone.utc)
        mock_data.taxa_retorno = Decimal("42.50")

        with patch("mecaniko.dashboard.routes.DashboardRepository") as mock_repo_cls:
            mock_repo_cls.return_value.get_dashboard = AsyncMock(return_value=mock_data)
            resp = await client.get(
                "/api/dashboard",
                headers={"Authorization": f"Bearer {_PILOT_KEY}"},
            )

        assert resp.status_code == 200
        body = resp.json()
        assert "taxa_retorno" in body, (
            f"Expected 'taxa_retorno' key in response body, got keys: {list(body.keys())}"
        )
        # Pydantic serialises Decimal fields as strings
        assert str(body["taxa_retorno"]) == "42.50", (
            f"Expected taxa_retorno='42.50', got {body['taxa_retorno']!r}"
        )
