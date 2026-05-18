from dataclasses import dataclass, field
from datetime import datetime, timedelta, timezone
from decimal import Decimal
from uuid import UUID

from sqlalchemy import false, func, select
from sqlalchemy.ext.asyncio import AsyncSession

from mecaniko.clientes.db import ClienteTable, VeiculoTable
from mecaniko.mecanicos.db import MecanicoTable
from mecaniko.os.db import LembreteRevisaoTable, OSTable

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
    os_rascunho: int
    os_em_andamento: int
    os_aguardando: int
    os_concluidas_mes: int
    top_clientes: list[tuple[UUID, str, Decimal, int]]
    servicos_mes: list[tuple[str | None, int, Decimal]]
    faturamento_por_dia: list[tuple[str, Decimal]]
    # OS pago count + average ticket per day, same 14-day window as
    # faturamento_por_dia. Used for sparklines on the dashboard KPIs.
    os_concluidas_por_dia: list[tuple[str, int]]
    ticket_medio_por_dia: list[tuple[str, Decimal]]
    faturamento_por_status: dict[str, Decimal]
    total_despesas_mes: Decimal
    comissoes_mes: list[dict]
    proximos_retornos: list[dict]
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

        # Q3: pipeline - all statuses (count + sum of total per status)
        q3 = await session.execute(
            select(OSTable.status, func.count(OSTable.id), func.sum(OSTable.total))
            .where(OSTable.oficina_id == oficina_id)
            .group_by(OSTable.status)
        )
        status_rows = list(q3.all())
        status_counts: dict[str, int] = {row[0]: row[1] for row in status_rows}
        status_totais: dict[str, Decimal] = {
            row[0]: Decimal(str(row[2] or 0)) for row in status_rows
        }
        # Aguardando bucket aggregates aguardando_aprovacao + aprovada (matches counts)
        valor_aguardando = (
            status_totais.get("aguardando_aprovacao", Decimal("0"))
            + status_totais.get("aprovada", Decimal("0"))
        )
        faturamento_por_status: dict[str, Decimal] = {
            "rascunho": status_totais.get("rascunho", Decimal("0")),
            "em_andamento": status_totais.get("em_andamento", Decimal("0")),
            "aguardando": valor_aguardando,
            "concluida": (
                status_totais.get("concluida", Decimal("0"))
                + status_totais.get("pago", Decimal("0"))
            ),
        }
        os_abertas = sum(status_counts.get(s, 0) for s in _OPEN_STATUSES)
        os_rascunho = status_counts.get("rascunho", 0)
        os_em_andamento = status_counts.get("em_andamento", 0)
        os_aguardando = (
            status_counts.get("aguardando_aprovacao", 0)
            + status_counts.get("aprovada", 0)
        )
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

        # Q5: service type breakdown this month (count + revenue)
        q5 = await session.execute(
            select(
                OSTable.tipo_servico,
                func.count(OSTable.id),
                func.coalesce(func.sum(OSTable.total), 0),
            )
            .where(
                OSTable.oficina_id == oficina_id,
                OSTable.criado_em >= periodo_inicio,
                OSTable.criado_em < periodo_fim,
            )
            .group_by(OSTable.tipo_servico)
            .order_by(func.count(OSTable.id).desc())
        )
        servicos_mes = [(row[0], row[1], Decimal(str(row[2]))) for row in q5.all()]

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

        # Q9: daily revenue + OS count + ticket médio — last 14 days
        fourteen_days_ago = now - timedelta(days=13)
        q9 = await session.execute(
            select(
                func.date(OSTable.criado_em),
                func.coalesce(func.sum(OSTable.total), 0),
                func.count(OSTable.id),
            )
            .where(
                OSTable.oficina_id == oficina_id,
                OSTable.status == "pago",
                OSTable.criado_em >= fourteen_days_ago,
            )
            .group_by(func.date(OSTable.criado_em))
        )
        daily_total: dict[str, Decimal] = {}
        daily_count: dict[str, int] = {}
        for row in q9.all():
            day = str(row[0])
            daily_total[day] = Decimal(str(row[1]))
            daily_count[day] = int(row[2])
        # Backfill missing days with 0 so the sparkline has 14 consecutive
        # points (avoids jagged x-axis when there are no OS on some days).
        faturamento_por_dia: list[tuple[str, Decimal]] = []
        os_concluidas_por_dia: list[tuple[str, int]] = []
        ticket_medio_por_dia: list[tuple[str, Decimal]] = []
        for i in range(13, -1, -1):
            day = str((now - timedelta(days=i)).date())
            total = daily_total.get(day, Decimal("0.00"))
            count = daily_count.get(day, 0)
            ticket = (
                (total / Decimal(count)).quantize(Decimal("0.01"))
                if count
                else Decimal("0.00")
            )
            faturamento_por_dia.append((day, total))
            os_concluidas_por_dia.append((day, count))
            ticket_medio_por_dia.append((day, ticket))

        # Q12: total despesas this month
        from mecaniko.despesas.db import DespesaTable
        q12 = await session.execute(
            select(func.coalesce(func.sum(DespesaTable.valor), 0)).where(
                DespesaTable.oficina_id == oficina_id,
                DespesaTable.criado_em >= periodo_inicio,
                DespesaTable.criado_em < periodo_fim,
            )
        )
        total_despesas_mes = Decimal(str(q12.scalar() or 0))

        # Q11: comissão por mecânico — sum of mão_obra on paid OS this month
        # × comissao_pct/100 per mecânico. Only includes mechanics with a
        # configured comissao_pct > 0.
        q11 = await session.execute(
            select(
                MecanicoTable.id,
                MecanicoTable.nome,
                MecanicoTable.comissao_pct,
                func.coalesce(func.sum(OSTable.total_mao_obra), 0),
                func.count(OSTable.id),
            )
            .join(OSTable, OSTable.mecanico_id == MecanicoTable.id)
            .where(
                MecanicoTable.oficina_id == oficina_id,
                MecanicoTable.comissao_pct.is_not(None),
                OSTable.status == "pago",
                OSTable.criado_em >= periodo_inicio,
                OSTable.criado_em < periodo_fim,
            )
            .group_by(MecanicoTable.id, MecanicoTable.nome, MecanicoTable.comissao_pct)
            .order_by(MecanicoTable.nome.asc())
        )
        comissoes_mes: list[dict] = []
        for row in q11.all():
            mao_obra = Decimal(str(row[3] or 0))
            pct = Decimal(str(row[2] or 0))
            valor = (mao_obra * pct / Decimal("100")).quantize(Decimal("0.01"))
            comissoes_mes.append({
                "mecanico_id": row[0],
                "mecanico_nome": row[1],
                "comissao_pct": pct,
                "total_mao_obra": mao_obra,
                "total_os": row[4],
                "comissao_valor": valor,
            })

        # Q10: upcoming maintenance reminders (next 5)
        q10 = await session.execute(
            select(
                ClienteTable.nome,
                LembreteRevisaoTable.veiculo_descricao,
                LembreteRevisaoTable.enviar_em,
            )
            .join(OSTable, LembreteRevisaoTable.os_id == OSTable.id)
            .join(VeiculoTable, OSTable.veiculo_id == VeiculoTable.id)
            .join(ClienteTable, VeiculoTable.cliente_id == ClienteTable.id)
            .where(
                OSTable.oficina_id == oficina_id,
                LembreteRevisaoTable.enviado == False,  # noqa: E712
                LembreteRevisaoTable.cancelado == False,  # noqa: E712
                LembreteRevisaoTable.enviar_em > now,
            )
            .order_by(LembreteRevisaoTable.enviar_em.asc())
            .limit(5)
        )
        proximos_retornos = [
            {
                "cliente_nome": row[0],
                "veiculo_descricao": row[1],
                "dias_restantes": max(0, (row[2] - now).days),
            }
            for row in q10.all()
        ]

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
            os_concluidas_por_dia=os_concluidas_por_dia,
            ticket_medio_por_dia=ticket_medio_por_dia,
            faturamento_por_status=faturamento_por_status,
            total_despesas_mes=total_despesas_mes,
            comissoes_mes=comissoes_mes,
            proximos_retornos=proximos_retornos,
            periodo_inicio=periodo_inicio,
            periodo_fim=periodo_fim,
            taxa_retorno=taxa_retorno,
            top_mecanico=top_mecanico,
            mecanicos_ociosos=mecanicos_ociosos,
        )
