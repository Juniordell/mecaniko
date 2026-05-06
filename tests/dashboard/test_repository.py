"""Failing tests for mecaniko.dashboard.repository.

RED by design — mecaniko.dashboard.repository does not exist yet.
Every test will fail with ImportError / ModuleNotFoundError until the
implementer creates that module.

Pattern mirrors tests/clientes/test_repository.py:
  - in-memory SQLite engine per test via db_session fixture
  - OS rows and client rows inserted directly via SQLAlchemy ORM
  - DashboardRepository.get_dashboard(session, oficina_id) exercised against
    the real SQLAlchemy queries (no mocking)
"""

from datetime import datetime, timezone
from decimal import Decimal
from uuid import uuid4

# Register all ORM tables on Base.metadata before init_db runs.
import mecaniko.clientes.db  # noqa: F401
import mecaniko.os.db  # noqa: F401
import pytest
from mecaniko.clientes.db import ClienteTable, VeiculoTable

# These imports will raise ImportError until production code exists.
from mecaniko.dashboard.repository import DashboardData, DashboardRepository
from mecaniko.database import get_engine, get_session_factory, init_db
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


def _make_os(
    *,
    oficina_id,
    veiculo_id,
    status: str = "pago",
    criado_em: datetime | None = None,
    total: Decimal = Decimal("100.00"),
    total_mao_obra: Decimal = Decimal("60.00"),
    total_pecas: Decimal = Decimal("40.00"),
    tipo_servico: str | None = "motor",
    numero: str | None = None,
) -> OSTable:
    if criado_em is None:
        criado_em = _now()
    return OSTable(
        id=uuid4(),
        numero=numero or f"OS-{uuid4().hex[:6].upper()}",
        status=status,
        criado_em=criado_em,
        atualizado_em=criado_em,
        oficina_id=oficina_id,
        mecanico_id=oficina_id,
        veiculo_id=veiculo_id,
        fotos=[],
        total=total,
        total_mao_obra=total_mao_obra,
        total_pecas=total_pecas,
        tipo_servico=tipo_servico,
    )


# ---------------------------------------------------------------------------
# TestRevenue — FR-02
# ---------------------------------------------------------------------------


class TestRevenue:
    """DashboardData revenue KPIs derived from OS where status='pago'."""

    async def test_faturamento_mes_sums_paid_os_this_month(self, db_session):
        """Two paid OS this month must produce faturamento_mes equal to their sum."""
        oficina_id = uuid4()
        cliente = _make_cliente(oficina_id)
        veiculo = _make_veiculo(cliente.id, oficina_id)
        db_session.add(cliente)
        db_session.add(veiculo)

        # Both OS are in the current month
        now = _now()
        os1 = _make_os(
            oficina_id=oficina_id,
            veiculo_id=veiculo.id,
            status="pago",
            criado_em=now,
            total=Decimal("100.00"),
        )
        os2 = _make_os(
            oficina_id=oficina_id,
            veiculo_id=veiculo.id,
            status="pago",
            criado_em=now,
            total=Decimal("200.00"),
        )
        db_session.add(os1)
        db_session.add(os2)
        await db_session.commit()

        repo = DashboardRepository()
        data = await repo.get_dashboard(db_session, oficina_id)

        assert isinstance(data, DashboardData)
        assert data.faturamento_mes == Decimal("300.00")

    async def test_faturamento_mes_excludes_non_pago_status(self, db_session):
        """An OS with status='concluida' this month must NOT be counted in faturamento_mes."""
        oficina_id = uuid4()
        cliente = _make_cliente(oficina_id)
        veiculo = _make_veiculo(cliente.id, oficina_id)
        db_session.add(cliente)
        db_session.add(veiculo)

        now = _now()
        os_concluida = _make_os(
            oficina_id=oficina_id,
            veiculo_id=veiculo.id,
            status="concluida",
            criado_em=now,
            total=Decimal("500.00"),
        )
        db_session.add(os_concluida)
        await db_session.commit()

        repo = DashboardRepository()
        data = await repo.get_dashboard(db_session, oficina_id)

        assert data.faturamento_mes == Decimal("0.00")

    async def test_faturamento_mes_is_zero_when_no_paid_os(self, db_session):
        """No paid OS at all must produce faturamento_mes=0.00."""
        oficina_id = uuid4()

        repo = DashboardRepository()
        data = await repo.get_dashboard(db_session, oficina_id)

        assert data.faturamento_mes == Decimal("0.00")

    async def test_faturamento_mes_anterior_uses_last_month(self, db_session):
        """A paid OS created last month must appear in faturamento_mes_anterior, not
        faturamento_mes."""
        oficina_id = uuid4()
        cliente = _make_cliente(oficina_id)
        veiculo = _make_veiculo(cliente.id, oficina_id)
        db_session.add(cliente)
        db_session.add(veiculo)

        now = _now()
        # Build a timestamp that is definitely in the previous month.
        if now.month == 1:
            last_month_dt = _dt(now.year - 1, 12, 15)
        else:
            last_month_dt = _dt(now.year, now.month - 1, 15)

        os_last = _make_os(
            oficina_id=oficina_id,
            veiculo_id=veiculo.id,
            status="pago",
            criado_em=last_month_dt,
            total=Decimal("350.00"),
        )
        db_session.add(os_last)
        await db_session.commit()

        repo = DashboardRepository()
        data = await repo.get_dashboard(db_session, oficina_id)

        assert data.faturamento_mes == Decimal("0.00")
        assert data.faturamento_mes_anterior == Decimal("350.00")

    async def test_ticket_medio_computed_correctly(self, db_session):
        """Two paid OS with totals 100.00 and 200.00 must yield ticket_medio=150.00."""
        oficina_id = uuid4()
        cliente = _make_cliente(oficina_id)
        veiculo = _make_veiculo(cliente.id, oficina_id)
        db_session.add(cliente)
        db_session.add(veiculo)

        now = _now()
        db_session.add(_make_os(
            oficina_id=oficina_id,
            veiculo_id=veiculo.id,
            status="pago",
            criado_em=now,
            total=Decimal("100.00"),
        ))
        db_session.add(_make_os(
            oficina_id=oficina_id,
            veiculo_id=veiculo.id,
            status="pago",
            criado_em=now,
            total=Decimal("200.00"),
        ))
        await db_session.commit()

        repo = DashboardRepository()
        data = await repo.get_dashboard(db_session, oficina_id)

        # ticket_medio = 300 / 2 = 150.00
        assert data.os_count_pago_mes == 2
        # ticket_medio is computed by the route, but the raw inputs must be right
        # so we verify the fields the route uses
        assert data.faturamento_mes == Decimal("300.00")
        assert data.os_count_pago_mes == 2

    async def test_ticket_medio_zero_when_no_paid_os(self, db_session):
        """os_count_pago_mes=0 when no paid OS exist so route can guard against zero division."""
        oficina_id = uuid4()

        repo = DashboardRepository()
        data = await repo.get_dashboard(db_session, oficina_id)

        assert data.os_count_pago_mes == 0
        assert data.faturamento_mes == Decimal("0.00")


# ---------------------------------------------------------------------------
# TestPipeline — FR-03
# ---------------------------------------------------------------------------


class TestPipeline:
    """DashboardData pipeline counts across all OS statuses."""

    async def test_os_abertas_counts_rascunho_aguardando_aprovada(self, db_session):
        """One OS in each of rascunho, aguardando_aprovacao, aprovada must yield os_abertas=3."""
        oficina_id = uuid4()
        cliente = _make_cliente(oficina_id)
        veiculo = _make_veiculo(cliente.id, oficina_id)
        db_session.add(cliente)
        db_session.add(veiculo)

        now = _now()
        for status in ("rascunho", "aguardando_aprovacao", "aprovada"):
            db_session.add(_make_os(
                oficina_id=oficina_id,
                veiculo_id=veiculo.id,
                status=status,
                criado_em=now,
            ))
        await db_session.commit()

        repo = DashboardRepository()
        data = await repo.get_dashboard(db_session, oficina_id)

        assert data.os_abertas == 3

    async def test_os_em_andamento_count(self, db_session):
        """Two OS in em_andamento must yield os_em_andamento=2."""
        oficina_id = uuid4()
        cliente = _make_cliente(oficina_id)
        veiculo = _make_veiculo(cliente.id, oficina_id)
        db_session.add(cliente)
        db_session.add(veiculo)

        now = _now()
        for _ in range(2):
            db_session.add(_make_os(
                oficina_id=oficina_id,
                veiculo_id=veiculo.id,
                status="em_andamento",
                criado_em=now,
            ))
        await db_session.commit()

        repo = DashboardRepository()
        data = await repo.get_dashboard(db_session, oficina_id)

        assert data.os_em_andamento == 2

    async def test_os_concluidas_mes_counts_concluida_and_pago_this_month(self, db_session):
        """OS with status 'concluida' or 'pago' created this month must be counted in
        os_concluidas_mes."""
        oficina_id = uuid4()
        cliente = _make_cliente(oficina_id)
        veiculo = _make_veiculo(cliente.id, oficina_id)
        db_session.add(cliente)
        db_session.add(veiculo)

        now = _now()
        # Two this month (concluida + pago)
        db_session.add(_make_os(
            oficina_id=oficina_id,
            veiculo_id=veiculo.id,
            status="concluida",
            criado_em=now,
        ))
        db_session.add(_make_os(
            oficina_id=oficina_id,
            veiculo_id=veiculo.id,
            status="pago",
            criado_em=now,
        ))

        # One from last month — must NOT count
        if now.month == 1:
            last_month_dt = _dt(now.year - 1, 12, 15)
        else:
            last_month_dt = _dt(now.year, now.month - 1, 15)
        db_session.add(_make_os(
            oficina_id=oficina_id,
            veiculo_id=veiculo.id,
            status="concluida",
            criado_em=last_month_dt,
        ))
        await db_session.commit()

        repo = DashboardRepository()
        data = await repo.get_dashboard(db_session, oficina_id)

        assert data.os_concluidas_mes == 2


# ---------------------------------------------------------------------------
# TestTopClientes — FR-04
# ---------------------------------------------------------------------------


class TestTopClientes:
    """DashboardData top_clientes list — sorted by total paid spend."""

    async def test_top_clientes_sorted_by_total_gasto_desc(self, db_session):
        """Client B with higher total spend must appear before client A."""
        oficina_id = uuid4()

        # Client A: 1 paid OS = 200.00
        cliente_a = _make_cliente(oficina_id, nome="Cliente A")
        veiculo_a = _make_veiculo(cliente_a.id, oficina_id)
        db_session.add(cliente_a)
        db_session.add(veiculo_a)

        # Client B: 1 paid OS = 600.00
        cliente_b = _make_cliente(oficina_id, nome="Cliente B")
        veiculo_b = _make_veiculo(cliente_b.id, oficina_id)
        db_session.add(cliente_b)
        db_session.add(veiculo_b)

        now = _now()
        db_session.add(_make_os(
            oficina_id=oficina_id,
            veiculo_id=veiculo_a.id,
            status="pago",
            criado_em=now,
            total=Decimal("200.00"),
        ))
        db_session.add(_make_os(
            oficina_id=oficina_id,
            veiculo_id=veiculo_b.id,
            status="pago",
            criado_em=now,
            total=Decimal("600.00"),
        ))
        await db_session.commit()

        repo = DashboardRepository()
        data = await repo.get_dashboard(db_session, oficina_id)

        # top_clientes is list[tuple[UUID, str, Decimal, int]] per spec
        assert len(data.top_clientes) >= 2
        # First entry must be Client B (highest spend)
        first_id, first_nome, first_total, first_count = data.top_clientes[0]
        assert first_id == cliente_b.id
        assert first_total == Decimal("600.00")

    async def test_top_clientes_limited_to_5(self, db_session):
        """top_clientes must return at most 5 entries even when more clients exist."""
        oficina_id = uuid4()

        now = _now()
        for i in range(8):
            cliente = _make_cliente(oficina_id, nome=f"Cliente {i}")
            veiculo = _make_veiculo(cliente.id, oficina_id)
            db_session.add(cliente)
            db_session.add(veiculo)
            await db_session.flush()
            db_session.add(_make_os(
                oficina_id=oficina_id,
                veiculo_id=veiculo.id,
                status="pago",
                criado_em=now,
                total=Decimal(str(100 + i * 10)),
            ))

        await db_session.commit()

        repo = DashboardRepository()
        data = await repo.get_dashboard(db_session, oficina_id)

        assert len(data.top_clientes) <= 5


# ---------------------------------------------------------------------------
# TestServicosMes — FR-05
# ---------------------------------------------------------------------------


class TestServicosMes:
    """DashboardData servicos_mes — service type mix for current month."""

    async def test_servicos_mes_groups_by_tipo_servico(self, db_session):
        """Three OS with tipo_servico='motor' and one with 'freios' must group correctly."""
        oficina_id = uuid4()
        cliente = _make_cliente(oficina_id)
        veiculo = _make_veiculo(cliente.id, oficina_id)
        db_session.add(cliente)
        db_session.add(veiculo)

        now = _now()
        for _ in range(3):
            db_session.add(_make_os(
                oficina_id=oficina_id,
                veiculo_id=veiculo.id,
                status="concluida",
                criado_em=now,
                tipo_servico="motor",
            ))
        db_session.add(_make_os(
            oficina_id=oficina_id,
            veiculo_id=veiculo.id,
            status="concluida",
            criado_em=now,
            tipo_servico="freios",
        ))
        await db_session.commit()

        repo = DashboardRepository()
        data = await repo.get_dashboard(db_session, oficina_id)

        # servicos_mes is list[tuple[str | None, int, Decimal]]
        groups = {tipo: count for tipo, count, _ in data.servicos_mes}
        assert groups.get("motor") == 3
        assert groups.get("freios") == 1

    async def test_servicos_mes_maps_none_to_sem_categoria(self, db_session):
        """An OS with tipo_servico=NULL this month must appear as ('sem_categoria', 1)."""
        oficina_id = uuid4()
        cliente = _make_cliente(oficina_id)
        veiculo = _make_veiculo(cliente.id, oficina_id)
        db_session.add(cliente)
        db_session.add(veiculo)

        now = _now()
        # OS with tipo_servico=None (NULL in DB)
        null_os = _make_os(
            oficina_id=oficina_id,
            veiculo_id=veiculo.id,
            status="rascunho",
            criado_em=now,
            tipo_servico=None,
        )
        db_session.add(null_os)
        await db_session.commit()

        repo = DashboardRepository()
        data = await repo.get_dashboard(db_session, oficina_id)

        # The raw data includes None — the route maps None → "sem_categoria".
        # The repository may return None or "sem_categoria"; we accept either to keep
        # the contract flexible, but the key "sem_categoria" must appear somewhere
        # in the final DashboardResponse (tested in test_routes.py).
        # Here we verify a row for NULL/sem_categoria is present with count 1.
        group_dict = {
            (tipo or "sem_categoria"): count for tipo, count, _ in data.servicos_mes
        }
        assert group_dict.get("sem_categoria") == 1


# ---------------------------------------------------------------------------
# TestPeriodo — FR-06
# ---------------------------------------------------------------------------


class TestPeriodo:
    """DashboardData periodo boundaries are computed correctly."""

    async def test_periodo_inicio_is_first_day_of_current_month(self, db_session):
        """periodo_inicio must be midnight UTC on the 1st of the current month."""
        oficina_id = uuid4()

        repo = DashboardRepository()
        data = await repo.get_dashboard(db_session, oficina_id)

        now = datetime.now(timezone.utc)
        expected_inicio = datetime(now.year, now.month, 1, 0, 0, 0, tzinfo=timezone.utc)

        # Compare year/month/day and hour only — ignore microseconds
        assert data.periodo_inicio.year == expected_inicio.year
        assert data.periodo_inicio.month == expected_inicio.month
        assert data.periodo_inicio.day == 1
        assert data.periodo_inicio.hour == 0
        assert data.periodo_inicio.minute == 0


# ---------------------------------------------------------------------------
# TestReturnRate — FR-07
# ---------------------------------------------------------------------------


class TestReturnRate:
    """DashboardData taxa_retorno — percentage of this-month clients who also had
    a paid OS in the 90-day window immediately before the current month.

    Formula: returning_clients / max(1, distinct_clients_this_month) * 100
    rounded to 2 decimal places.

    RED: DashboardData has no taxa_retorno field yet — all three tests will fail
    with AttributeError (or ValidationError if Pydantic rejects extra fields)
    until the implementer adds the field and the query.
    """

    @pytest.mark.fast
    async def test_taxa_retorno_zero_when_no_returning_clients(self, db_session):
        """Client A has an OS this month but no prior OS → taxa_retorno must be 0.00."""
        oficina_id = uuid4()
        cliente_a = _make_cliente(oficina_id, nome="Cliente A")
        veiculo_a = _make_veiculo(cliente_a.id, oficina_id)
        db_session.add(cliente_a)
        db_session.add(veiculo_a)

        # One paid OS this month, no history
        now = _now()
        db_session.add(_make_os(
            oficina_id=oficina_id,
            veiculo_id=veiculo_a.id,
            status="pago",
            criado_em=now,
        ))
        await db_session.commit()

        repo = DashboardRepository()
        data = await repo.get_dashboard(db_session, oficina_id)

        assert data.taxa_retorno == Decimal("0.00")

    @pytest.mark.fast
    async def test_taxa_retorno_100_when_all_clients_returning(self, db_session):
        """Client A has a paid OS last month AND one this month → taxa_retorno must be 100.00."""
        oficina_id = uuid4()
        cliente_a = _make_cliente(oficina_id, nome="Cliente A")
        veiculo_a = _make_veiculo(cliente_a.id, oficina_id)
        db_session.add(cliente_a)
        db_session.add(veiculo_a)

        now = _now()
        # Prior OS: 30 days ago (within the 90-day window before this month)
        prior_dt = _dt(
            now.year if now.month > 1 else now.year - 1,
            now.month - 1 if now.month > 1 else 12,
            15,
        )
        db_session.add(_make_os(
            oficina_id=oficina_id,
            veiculo_id=veiculo_a.id,
            status="pago",
            criado_em=prior_dt,
        ))
        # Current-month OS
        db_session.add(_make_os(
            oficina_id=oficina_id,
            veiculo_id=veiculo_a.id,
            status="pago",
            criado_em=now,
        ))
        await db_session.commit()

        repo = DashboardRepository()
        data = await repo.get_dashboard(db_session, oficina_id)

        assert data.taxa_retorno == Decimal("100.00")

    @pytest.mark.fast
    async def test_taxa_retorno_50_when_half_returning(self, db_session):
        """Client A returns (prior + current OS), Client B is new (current only) → 50.00."""
        oficina_id = uuid4()

        # --- Client A: returning ---
        cliente_a = _make_cliente(oficina_id, nome="Cliente A")
        veiculo_a = _make_veiculo(cliente_a.id, oficina_id)
        db_session.add(cliente_a)
        db_session.add(veiculo_a)

        # --- Client B: first visit ---
        cliente_b = _make_cliente(oficina_id, nome="Cliente B")
        veiculo_b = _make_veiculo(cliente_b.id, oficina_id)
        db_session.add(cliente_b)
        db_session.add(veiculo_b)

        now = _now()
        prior_dt = _dt(
            now.year if now.month > 1 else now.year - 1,
            now.month - 1 if now.month > 1 else 12,
            10,
        )

        # Client A prior OS
        db_session.add(_make_os(
            oficina_id=oficina_id,
            veiculo_id=veiculo_a.id,
            status="pago",
            criado_em=prior_dt,
        ))
        # Client A current OS
        db_session.add(_make_os(
            oficina_id=oficina_id,
            veiculo_id=veiculo_a.id,
            status="pago",
            criado_em=now,
        ))
        # Client B current OS only
        db_session.add(_make_os(
            oficina_id=oficina_id,
            veiculo_id=veiculo_b.id,
            status="pago",
            criado_em=now,
        ))
        await db_session.commit()

        repo = DashboardRepository()
        data = await repo.get_dashboard(db_session, oficina_id)

        # 1 returning out of 2 distinct clients = 50.00 %
        assert data.taxa_retorno == Decimal("50.00")
