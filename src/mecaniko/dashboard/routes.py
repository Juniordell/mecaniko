from decimal import Decimal

from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from mecaniko.auth import Oficina, get_current_oficina
from mecaniko.dashboard.models import (
    ComissaoItem,
    DashboardResponse,
    ProximoRetorno,
    TipoServicoItem,
    TopCliente,
    TopMecanico,
)
from mecaniko.dashboard.repository import DashboardRepository
from mecaniko.database import get_session

router = APIRouter(prefix="/api")


@router.get("/dashboard", response_model=DashboardResponse)
async def get_dashboard(
    oficina: Oficina = Depends(get_current_oficina),
    session: AsyncSession = Depends(get_session),
) -> DashboardResponse:
    repo = DashboardRepository()
    data = await repo.get_dashboard(session, oficina.id)

    ticket_medio = (
        data.faturamento_mes / data.os_count_pago_mes
        if data.os_count_pago_mes > 0
        else Decimal("0.00")
    )

    return DashboardResponse(
        faturamento_mes=data.faturamento_mes,
        faturamento_mes_anterior=data.faturamento_mes_anterior,
        ticket_medio=ticket_medio,
        total_mao_obra_mes=data.total_mao_obra_mes,
        total_pecas_mes=data.total_pecas_mes,
        os_abertas=data.os_abertas,
        os_rascunho=data.os_rascunho,
        os_em_andamento=data.os_em_andamento,
        os_aguardando=data.os_aguardando,
        os_concluidas_mes=data.os_concluidas_mes,
        top_clientes=[
            TopCliente(
                cliente_id=c[0],
                cliente_nome=c[1],
                total_gasto=c[2],
                total_os=c[3],
            )
            for c in data.top_clientes
        ],
        servicos_mes=[
            TipoServicoItem(
                tipo_servico=s[0] if s[0] is not None else "sem_categoria",
                total_os=s[1],
                faturamento=s[2],
            )
            for s in data.servicos_mes
        ],
        faturamento_por_dia=data.faturamento_por_dia,
        os_concluidas_por_dia=data.os_concluidas_por_dia,
        ticket_medio_por_dia=data.ticket_medio_por_dia,
        faturamento_por_status=data.faturamento_por_status,
        total_despesas_mes=data.total_despesas_mes,
        comissoes_mes=[
            ComissaoItem(
                mecanico_id=c["mecanico_id"],
                mecanico_nome=c["mecanico_nome"],
                comissao_pct=c["comissao_pct"],
                total_mao_obra=c["total_mao_obra"],
                total_os=c["total_os"],
                comissao_valor=c["comissao_valor"],
            )
            for c in data.comissoes_mes
        ],
        proximos_retornos=[
            ProximoRetorno(
                cliente_nome=r["cliente_nome"],
                veiculo_descricao=r["veiculo_descricao"],
                dias_restantes=r["dias_restantes"],
            )
            for r in data.proximos_retornos
        ],
        periodo_inicio=data.periodo_inicio,
        periodo_fim=data.periodo_fim,
        taxa_retorno=data.taxa_retorno,
        top_mecanico=(
            TopMecanico(
                mecanico_id=data.top_mecanico["mecanico_id"],
                mecanico_nome=data.top_mecanico["mecanico_nome"],
                total_faturado=data.top_mecanico["total_faturado"],
                total_os=data.top_mecanico["total_os"],
            )
            if isinstance(data.top_mecanico, dict)
            else None
        ),
        mecanicos_ociosos=(
            data.mecanicos_ociosos if isinstance(data.mecanicos_ociosos, list) else []
        ),
    )
