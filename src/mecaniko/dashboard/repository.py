from dataclasses import dataclass, field
from datetime import datetime, timedelta, timezone
from decimal import Decimal
from uuid import UUID

from sqlalchemy import false, func, select
from sqlalchemy.ext.asyncio import AsyncSession

from mecaniko.clientes.db import ClienteTable, VeiculoTable
from mecaniko.mecanicos.db import MecanicoTable
from mecaniko.os.db import OSTable

_OPEN_STATUSES = {"rascunho", "aguardando_aprovacao", "aprovada"}
_CLOSED_STATUSES = {"concluida", "pago"}


@dataclass
class DashboardData:
    faturamento_mes: Decimal
    faturamento_mes_anterior: Decimal
    total_mao_obra_mes: Decimal
    total_pecas_mes: Decimal
    os_count_pago_mes: int
    os_abertas: int
    os_em_andamento: int
    os_concluidas_mes: int
    top_clientes: list[tuple[UUID, str, Decimal, int]]
    servicos_mes: list[tuple[str | None, int]]
    periodo_inicio: datetime
    periodo_fim: datetime
    taxa_retorno: Decimal = field(default_factory=lambda: Decimal("0.00"))
    top_mecanico: dict | None = field(default=None)
    mecanicos_ociosos: list[str] = field(default_factory=list)


class DashboardRepository:
    async def get_dashboard(
        self, session: AsyncSession, oficina_id: UUID
    ) -> DashboardData:
        now = datetime.now(timezone.utc)
        periodo_inicio = now.replace(day=1, hour=0, minute=0, second=0, microsecond=0)
        periodo_fim = now

        # First day of previous month
        if periodo_inicio.month == 1:
            ant_inicio = periodo_inicio.replace(year=periodo_inicio.year - 1, month=12)
        else:
            ant_inicio = periodo_inicio.replace(month=periodo_inicio.month - 1)

        # Q1: revenue this month
        q1 = await session.execute(
            select(
                func.coalesce(func.sum(OSTable.total), 0),
                func.coalesce(func.sum(OSTable.total_mao_obra), 0),
                func.coalesce(func.sum(OSTable.total_pecas), 0),
                func.count(OSTable.id),
            ).where(
                OSTable.oficina_id == oficina_id,
                OSTable.status == "pago",
                OSTable.criado_em >= periodo_inicio,
                OSTable.criado_em < periodo_fim,
            )
        )
        r1 = q1.one()
        faturamento_mes = Decimal(str(r1[0]))
        total_mao_obra_mes = Decimal(str(r1[1]))
        total_pecas_mes = Decimal(str(r1[2]))
        os_count_pago_mes = r1[3]

        # Q2: revenue last month
        q2 = await session.execute(
            select(func.coalesce(func.sum(OSTable.total), 0)).where(
                OSTable.oficina_id == oficina_id,
                OSTable.status == "pago",
                OSTable.criado_em >= ant_inicio,
                OSTable.criado_em < periodo_inicio,
            )
        )
        faturamento_mes_anterior = Decimal(str(q2.scalar()))

        # Q3: pipeline - all statuses
        q3 = await session.execute(
            select(OSTable.status, func.count(OSTable.id))
            .where(OSTable.oficina_id == oficina_id)
            .group_by(OSTable.status)
        )
        status_counts: dict[str, int] = {row[0]: row[1] for row in q3.all()}
        os_abertas = sum(status_counts.get(s, 0) for s in _OPEN_STATUSES)
        os_em_andamento = status_counts.get("em_andamento", 0)
        os_concluidas_mes_q = await session.execute(
            select(func.count(OSTable.id)).where(
                OSTable.oficina_id == oficina_id,
                OSTable.status.in_(list(_CLOSED_STATUSES)),
                OSTable.criado_em >= periodo_inicio,
                OSTable.criado_em < periodo_fim,
            )
        )
        os_concluidas_mes = os_concluidas_mes_q.scalar() or 0

        # Q4: top 5 clients by total spend
        q4 = await session.execute(
            select(
                ClienteTable.id,
                ClienteTable.nome,
                func.sum(OSTable.total),
                func.count(OSTable.id),
            )
            .join(VeiculoTable, OSTable.veiculo_id == VeiculoTable.id)
            .join(ClienteTable, VeiculoTable.cliente_id == ClienteTable.id)
            .where(OSTable.oficina_id == oficina_id, OSTable.status == "pago")
            .group_by(ClienteTable.id, ClienteTable.nome)
            .order_by(func.sum(OSTable.total).desc())
            .limit(5)
        )
        top_clientes = [
            (row[0], row[1], Decimal(str(row[2])), row[3])
            for row in q4.all()
        ]

        # Q5: service type breakdown this month
        q5 = await session.execute(
            select(OSTable.tipo_servico, func.count(OSTable.id))
            .where(
                OSTable.oficina_id == oficina_id,
                OSTable.criado_em >= periodo_inicio,
                OSTable.criado_em < periodo_fim,
            )
            .group_by(OSTable.tipo_servico)
            .order_by(func.count(OSTable.id).desc())
        )
        servicos_mes = [(row[0], row[1]) for row in q5.all()]

        # Q6: return rate — clients active this month who also had an OS in prior 90 days
        ninety_days_ago = periodo_inicio - timedelta(days=90)

        q6_current = await session.execute(
            select(VeiculoTable.cliente_id)
            .join(OSTable, OSTable.veiculo_id == VeiculoTable.id)
            .where(
                OSTable.oficina_id == oficina_id,
                OSTable.criado_em >= periodo_inicio,
                OSTable.criado_em < periodo_fim,
            )
            .distinct()
        )
        clients_this_month = set(q6_current.scalars().all())

        q6_prior = await session.execute(
            select(VeiculoTable.cliente_id)
            .join(OSTable, OSTable.veiculo_id == VeiculoTable.id)
            .where(
                OSTable.oficina_id == oficina_id,
                OSTable.criado_em >= ninety_days_ago,
                OSTable.criado_em < periodo_inicio,
                VeiculoTable.cliente_id.in_(list(clients_this_month))
                if clients_this_month
                else false(),
            )
            .distinct()
        )
        returning_clients = set(q6_prior.scalars().all())

        total_this_month = len(clients_this_month)
        returning_count = len(returning_clients)
        taxa_retorno = (
            Decimal(str(returning_count)) / Decimal(str(total_this_month)) * Decimal("100")
            if total_this_month > 0
            else Decimal("0.00")
        ).quantize(Decimal("0.01"))

        # Q7: top mechanic by total from pago OS this month
        q7 = await session.execute(
            select(
                MecanicoTable.id,
                MecanicoTable.nome,
                func.sum(OSTable.total),
                func.count(OSTable.id),
            )
            .join(OSTable, OSTable.mecanico_id == MecanicoTable.id)
            .where(
                OSTable.oficina_id == oficina_id,
                OSTable.status == "pago",
                OSTable.criado_em >= periodo_inicio,
                OSTable.criado_em < periodo_fim,
            )
            .group_by(MecanicoTable.id, MecanicoTable.nome)
            .order_by(func.sum(OSTable.total).desc())
            .limit(1)
        )
        top_row = q7.first()
        top_mecanico: dict | None = None
        if top_row is not None:
            top_mecanico = {
                "mecanico_id": top_row[0],
                "mecanico_nome": top_row[1],
                "total_faturado": Decimal(str(top_row[2])),
                "total_os": top_row[3],
            }

        # Q8: idle mechanics — active mechanics with no em_andamento OS
        q8_all = await session.execute(
            select(MecanicoTable.nome)
            .where(
                MecanicoTable.oficina_id == oficina_id,
                MecanicoTable.ativo == True,  # noqa: E712
            )
        )
        all_nomes = [row[0] for row in q8_all.all()]

        q8_busy = await session.execute(
            select(MecanicoTable.nome)
            .join(OSTable, OSTable.mecanico_id == MecanicoTable.id)
            .where(
                MecanicoTable.oficina_id == oficina_id,
                MecanicoTable.ativo == True,  # noqa: E712
                OSTable.status == "em_andamento",
            )
            .distinct()
        )
        busy_nomes = {row[0] for row in q8_busy.all()}

        mecanicos_ociosos = [nome for nome in all_nomes if nome not in busy_nomes]

        return DashboardData(
            faturamento_mes=faturamento_mes,
            faturamento_mes_anterior=faturamento_mes_anterior,
            total_mao_obra_mes=total_mao_obra_mes,
            total_pecas_mes=total_pecas_mes,
            os_count_pago_mes=os_count_pago_mes,
            os_abertas=os_abertas,
            os_em_andamento=os_em_andamento,
            os_concluidas_mes=os_concluidas_mes,
            top_clientes=top_clientes,
            servicos_mes=servicos_mes,
            periodo_inicio=periodo_inicio,
            periodo_fim=periodo_fim,
            taxa_retorno=taxa_retorno,
            top_mecanico=top_mecanico,
            mecanicos_ociosos=mecanicos_ociosos,
        )
