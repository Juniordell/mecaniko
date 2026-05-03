"""Failing tests for mechanic KPI additions to the dashboard (FR-05 of Module 7).

RED by design — mecaniko.mecanicos.db and the mecanico KPI fields on DashboardData
do not exist yet. Every test will fail with ImportError / AttributeError until the
implementer:
  1. Creates MecanicoTable in mecaniko.mecanicos.db
  2. Adds top_mecanico and mecanicos_ociosos fields to DashboardData
  3. Extends DashboardRepository.get_dashboard() to compute those KPIs

Pattern mirrors tests/dashboard/test_repository.py:
  - in-memory SQLite engine per test via db_session fixture
  - rows inserted directly via SQLAlchemy ORM
  - DashboardRepository.get_dashboard(session, oficina_id) tested against real queries
"""

from datetime import datetime, timezone
from decimal import Decimal
from uuid import uuid4

import pytest

# These imports will raise ImportError until production code exists.
from mecaniko.dashboard.repository import DashboardData, DashboardRepository

# Register all ORM tables on Base.metadata before init_db runs.
import mecaniko.clientes.db  # noqa: F401
import mecaniko.os.db  # noqa: F401

# This import will raise ImportError until the implementer creates the module.
import mecaniko.mecanicos.db  # noqa: F401

from mecaniko.clientes.db import ClienteTable, VeiculoTable
from mecaniko.database import get_engine, get_session_factory, init_db

# This import will raise ImportError until the implementer creates MecanicoTable.
from mecaniko.mecanicos.db import MecanicoTable
from mecaniko.os.db import OSTable

IN_MEMORY_URL = "sqlite+aiosqlite:///:memory:"


# ---------------------------------------------------------------------------
# Fixtures
# ---------------------------------------------------------------------------


@pytest.fixture
async def db_session():
    """Spin up an in-memory SQLite DB, create all tables, yield an async session."""
    engine = get_engine(IN_MEMORY_URL)
    await init_db(engine)
    factory = get_session_factory(engine)
    session = factory()
    try:
        yield session
    finally:
        await session.close()
        await engine.dispose()


# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------


def _now() -> datetime:
    return datetime.now(timezone.utc)


def _dt(year: int, month: int, day: int) -> datetime:
    return datetime(year, month, day, 12, 0, 0, tzinfo=timezone.utc)


def _make_cliente(oficina_id, nome: str = "Cliente Teste") -> ClienteTable:
    return ClienteTable(
        id=uuid4(),
        nome=nome,
        telefone="+5551988880000",
        oficina_id=oficina_id,
    )


def _make_veiculo(cliente_id, oficina_id) -> VeiculoTable:
    return VeiculoTable(
        id=uuid4(),
        placa=f"TST{uuid4().hex[:4].upper()}",
        marca="Ford",
        modelo="Ka",
        ano=2020,
        cliente_id=cliente_id,
        oficina_id=oficina_id,
    )


def _make_mecanico(
    *,
    oficina_id,
    nome: str = "Mecânico Teste",
    especialidade: str = "motor",
    ativo: bool = True,
) -> MecanicoTable:
    return MecanicoTable(
        id=uuid4(),
        nome=nome,
        especialidade=especialidade,
        ativo=ativo,
        oficina_id=oficina_id,
    )


def _make_os(
    *,
    oficina_id,
    veiculo_id,
    mecanico_id=None,
    status: str = "pago",
    criado_em: datetime | None = None,
    total: Decimal = Decimal("100.00"),
) -> OSTable:
    if criado_em is None:
        criado_em = _now()
    return OSTable(
        id=uuid4(),
        numero=f"OS-{uuid4().hex[:6].upper()}",
        status=status,
        criado_em=criado_em,
        atualizado_em=criado_em,
        oficina_id=oficina_id,
        mecanico_id=mecanico_id or uuid4(),
        veiculo_id=veiculo_id,
        fotos=[],
        total=total,
        total_mao_obra=Decimal("60.00"),
        total_pecas=Decimal("40.00"),
        tipo_servico="motor",
    )


# ---------------------------------------------------------------------------
# TestTopMecanico — FR-05: top_mecanico KPI
# ---------------------------------------------------------------------------


class TestTopMecanico:
    """DashboardData.top_mecanico — the mechanic with the highest total from pago OS this month.

    RED: DashboardData has no top_mecanico field; DashboardRepository does not compute it.
    All tests will fail with AttributeError until the implementer adds the field and query.
    """

    @pytest.mark.fast
    async def test_top_mecanico_returns_mecanico_with_highest_faturamento(self, db_session):
        """When two mechanics each have pago OS this month, top_mecanico is the one
        with the highest total_faturado, containing mecanico_id, mecanico_nome,
        total_faturado, and total_os.

        RED: DashboardData has no top_mecanico attribute.
        """
        oficina_id = uuid4()
        cliente = _make_cliente(oficina_id)
        veiculo = _make_veiculo(cliente.id, oficina_id)
        db_session.add(cliente)
        db_session.add(veiculo)

        mecanico_a = _make_mecanico(oficina_id=oficina_id, nome="Mecânico A")
        mecanico_b = _make_mecanico(oficina_id=oficina_id, nome="Mecânico B")
        db_session.add(mecanico_a)
        db_session.add(mecanico_b)

        now = _now()
        # Mechanic A: 1 pago OS = 200.00
        db_session.add(_make_os(
            oficina_id=oficina_id,
            veiculo_id=veiculo.id,
            mecanico_id=mecanico_a.id,
            status="pago",
            criado_em=now,
            total=Decimal("200.00"),
        ))
        # Mechanic B: 1 pago OS = 500.00 (winner)
        db_session.add(_make_os(
            oficina_id=oficina_id,
            veiculo_id=veiculo.id,
            mecanico_id=mecanico_b.id,
            status="pago",
            criado_em=now,
            total=Decimal("500.00"),
        ))
        await db_session.commit()

        repo = DashboardRepository()
        data = await repo.get_dashboard(db_session, oficina_id)

        assert isinstance(data, DashboardData)
        # AttributeError here until top_mecanico field is added to DashboardData
        assert data.top_mecanico is not None, "top_mecanico must not be None when mechanics exist"

        top = data.top_mecanico
        assert top["mecanico_id"] == mecanico_b.id, (
            f"top_mecanico must be Mechanic B (highest total). "
            f"Expected id={mecanico_b.id}, got {top.get('mecanico_id')}"
        )
        assert top["mecanico_nome"] == "Mecânico B", (
            f"top_mecanico nome must be 'Mecânico B', got '{top.get('mecanico_nome')}'"
        )
        assert top["total_faturado"] == Decimal("500.00"), (
            f"total_faturado must be 500.00, got {top.get('total_faturado')}"
        )
        assert top["total_os"] == 1, (
            f"total_os must be 1, got {top.get('total_os')}"
        )

    @pytest.mark.fast
    async def test_top_mecanico_includes_required_keys(self, db_session):
        """top_mecanico dict must contain mecanico_id, mecanico_nome, total_faturado, total_os.

        RED: DashboardData has no top_mecanico attribute.
        """
        oficina_id = uuid4()
        cliente = _make_cliente(oficina_id)
        veiculo = _make_veiculo(cliente.id, oficina_id)
        db_session.add(cliente)
        db_session.add(veiculo)

        mecanico = _make_mecanico(oficina_id=oficina_id, nome="Mecânico Único")
        db_session.add(mecanico)

        now = _now()
        db_session.add(_make_os(
            oficina_id=oficina_id,
            veiculo_id=veiculo.id,
            mecanico_id=mecanico.id,
            status="pago",
            criado_em=now,
            total=Decimal("300.00"),
        ))
        await db_session.commit()

        repo = DashboardRepository()
        data = await repo.get_dashboard(db_session, oficina_id)

        top = data.top_mecanico
        required_keys = {"mecanico_id", "mecanico_nome", "total_faturado", "total_os"}
        missing = required_keys - set(top.keys())
        assert not missing, (
            f"top_mecanico is missing required keys: {missing}. Got: {list(top.keys())}"
        )

    @pytest.mark.fast
    async def test_top_mecanico_is_none_when_no_mechanics(self, db_session):
        """When the oficina has no mechanics and no OS, top_mecanico must be None.

        RED: DashboardData has no top_mecanico attribute.
        """
        oficina_id = uuid4()

        repo = DashboardRepository()
        data = await repo.get_dashboard(db_session, oficina_id)

        # AttributeError here until top_mecanico field is added to DashboardData
        assert data.top_mecanico is None, (
            f"top_mecanico must be None when no mechanics exist, got {data.top_mecanico}"
        )

    @pytest.mark.fast
    async def test_top_mecanico_counts_multiple_os(self, db_session):
        """When a mechanic has 3 pago OS this month, total_os must be 3.

        RED: DashboardData has no top_mecanico attribute.
        """
        oficina_id = uuid4()
        cliente = _make_cliente(oficina_id)
        veiculo = _make_veiculo(cliente.id, oficina_id)
        db_session.add(cliente)
        db_session.add(veiculo)

        mecanico = _make_mecanico(oficina_id=oficina_id, nome="Mecânico Prolífico")
        db_session.add(mecanico)

        now = _now()
        for _ in range(3):
            db_session.add(_make_os(
                oficina_id=oficina_id,
                veiculo_id=veiculo.id,
                mecanico_id=mecanico.id,
                status="pago",
                criado_em=now,
                total=Decimal("150.00"),
            ))
        await db_session.commit()

        repo = DashboardRepository()
        data = await repo.get_dashboard(db_session, oficina_id)

        top = data.top_mecanico
        assert top["total_os"] == 3, (
            f"total_os must be 3 for a mechanic with 3 pago OS, got {top.get('total_os')}"
        )
        assert top["total_faturado"] == Decimal("450.00"), (
            f"total_faturado must be 450.00, got {top.get('total_faturado')}"
        )


# ---------------------------------------------------------------------------
# TestMecanicosOciosos — FR-05: mecanicos_ociosos KPI
# ---------------------------------------------------------------------------


class TestMecanicosOciosos:
    """DashboardData.mecanicos_ociosos — list of mechanic names with no em_andamento OS.

    RED: DashboardData has no mecanicos_ociosos field; DashboardRepository does not
    compute it. All tests will fail with AttributeError until the implementer adds
    the field and query.
    """

    @pytest.mark.fast
    async def test_mecanicos_ociosos_includes_mechanic_with_no_active_os(self, db_session):
        """A mechanic with no em_andamento OS must appear in mecanicos_ociosos.

        RED: DashboardData has no mecanicos_ociosos attribute.
        """
        oficina_id = uuid4()
        cliente = _make_cliente(oficina_id)
        veiculo = _make_veiculo(cliente.id, oficina_id)
        db_session.add(cliente)
        db_session.add(veiculo)

        mecanico = _make_mecanico(oficina_id=oficina_id, nome="Mecânico Ocioso")
        db_session.add(mecanico)
        # No OS assigned to this mechanic at all
        await db_session.commit()

        repo = DashboardRepository()
        data = await repo.get_dashboard(db_session, oficina_id)

        # AttributeError here until mecanicos_ociosos field is added
        assert isinstance(data.mecanicos_ociosos, list), (
            f"mecanicos_ociosos must be a list, got {type(data.mecanicos_ociosos)}"
        )
        assert "Mecânico Ocioso" in data.mecanicos_ociosos, (
            f"Mechanic with no active OS must appear in mecanicos_ociosos. "
            f"Got: {data.mecanicos_ociosos}"
        )

    @pytest.mark.fast
    async def test_mecanicos_ociosos_excludes_mechanic_with_active_os(self, db_session):
        """A mechanic with an em_andamento OS must NOT appear in mecanicos_ociosos.

        RED: DashboardData has no mecanicos_ociosos attribute.
        """
        oficina_id = uuid4()
        cliente = _make_cliente(oficina_id)
        veiculo = _make_veiculo(cliente.id, oficina_id)
        db_session.add(cliente)
        db_session.add(veiculo)

        mecanico = _make_mecanico(oficina_id=oficina_id, nome="Mecânico Ativo")
        db_session.add(mecanico)

        now = _now()
        db_session.add(_make_os(
            oficina_id=oficina_id,
            veiculo_id=veiculo.id,
            mecanico_id=mecanico.id,
            status="em_andamento",
            criado_em=now,
        ))
        await db_session.commit()

        repo = DashboardRepository()
        data = await repo.get_dashboard(db_session, oficina_id)

        assert "Mecânico Ativo" not in data.mecanicos_ociosos, (
            f"Mechanic with em_andamento OS must NOT be in mecanicos_ociosos. "
            f"Got: {data.mecanicos_ociosos}"
        )

    @pytest.mark.fast
    async def test_mecanicos_ociosos_empty_when_all_mechanics_active(self, db_session):
        """When every mechanic has an em_andamento OS, mecanicos_ociosos must be [].

        RED: DashboardData has no mecanicos_ociosos attribute.
        """
        oficina_id = uuid4()
        cliente = _make_cliente(oficina_id)
        veiculo = _make_veiculo(cliente.id, oficina_id)
        db_session.add(cliente)
        db_session.add(veiculo)

        now = _now()
        for i in range(3):
            mecanico = _make_mecanico(oficina_id=oficina_id, nome=f"Mecânico {i}")
            db_session.add(mecanico)
            await db_session.flush()
            db_session.add(_make_os(
                oficina_id=oficina_id,
                veiculo_id=veiculo.id,
                mecanico_id=mecanico.id,
                status="em_andamento",
                criado_em=now,
            ))

        await db_session.commit()

        repo = DashboardRepository()
        data = await repo.get_dashboard(db_session, oficina_id)

        assert data.mecanicos_ociosos == [], (
            f"mecanicos_ociosos must be [] when all mechanics are active. "
            f"Got: {data.mecanicos_ociosos}"
        )

    @pytest.mark.fast
    async def test_mecanicos_ociosos_empty_when_no_mechanics(self, db_session):
        """When no mechanics exist for the oficina, mecanicos_ociosos must be [].

        RED: DashboardData has no mecanicos_ociosos attribute.
        """
        oficina_id = uuid4()

        repo = DashboardRepository()
        data = await repo.get_dashboard(db_session, oficina_id)

        # AttributeError here until mecanicos_ociosos field is added
        assert data.mecanicos_ociosos == [], (
            f"mecanicos_ociosos must be [] when no mechanics exist. "
            f"Got: {data.mecanicos_ociosos}"
        )

    @pytest.mark.fast
    async def test_mecanicos_ociosos_mixed_scenario(self, db_session):
        """When mechanic A is active (em_andamento OS) and mechanic B is idle,
        only mechanic B must appear in mecanicos_ociosos.

        RED: DashboardData has no mecanicos_ociosos attribute.
        """
        oficina_id = uuid4()
        cliente = _make_cliente(oficina_id)
        veiculo = _make_veiculo(cliente.id, oficina_id)
        db_session.add(cliente)
        db_session.add(veiculo)

        mecanico_ativo = _make_mecanico(oficina_id=oficina_id, nome="Mecânico Ativo")
        mecanico_ocioso = _make_mecanico(oficina_id=oficina_id, nome="Mecânico Ocioso")
        db_session.add(mecanico_ativo)
        db_session.add(mecanico_ocioso)

        now = _now()
        # Only the active mechanic has an em_andamento OS
        db_session.add(_make_os(
            oficina_id=oficina_id,
            veiculo_id=veiculo.id,
            mecanico_id=mecanico_ativo.id,
            status="em_andamento",
            criado_em=now,
        ))
        await db_session.commit()

        repo = DashboardRepository()
        data = await repo.get_dashboard(db_session, oficina_id)

        assert "Mecânico Ocioso" in data.mecanicos_ociosos, (
            f"Mecânico Ocioso must appear in mecanicos_ociosos. Got: {data.mecanicos_ociosos}"
        )
        assert "Mecânico Ativo" not in data.mecanicos_ociosos, (
            f"Mecânico Ativo must NOT appear in mecanicos_ociosos. Got: {data.mecanicos_ociosos}"
        )
