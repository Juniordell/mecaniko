from datetime import datetime
from decimal import Decimal
from uuid import UUID

from pydantic import BaseModel


class TopCliente(BaseModel):
    cliente_id: UUID
    cliente_nome: str
    total_gasto: Decimal
    total_os: int


class TipoServicoItem(BaseModel):
    tipo_servico: str
    total_os: int
    faturamento: Decimal = Decimal("0.00")


class ProximoRetorno(BaseModel):
    cliente_nome: str
    veiculo_descricao: str
    dias_restantes: int


class TopMecanico(BaseModel):
    mecanico_id: UUID
    mecanico_nome: str
    total_faturado: Decimal
    total_os: int


class ComissaoItem(BaseModel):
    mecanico_id: UUID
    mecanico_nome: str
    comissao_pct: Decimal
    total_mao_obra: Decimal
    total_os: int
    comissao_valor: Decimal


class DashboardResponse(BaseModel):
    faturamento_mes: Decimal
    faturamento_mes_anterior: Decimal
    ticket_medio: Decimal
    total_mao_obra_mes: Decimal
    total_pecas_mes: Decimal
    os_abertas: int
    os_rascunho: int
    os_em_andamento: int
    os_aguardando: int
    os_concluidas_mes: int
    top_clientes: list[TopCliente]
    servicos_mes: list[TipoServicoItem]
    faturamento_por_dia: list[tuple[str, Decimal]]
    # Same 14-day window as faturamento_por_dia, used by the sparklines
    # next to the OS finalizadas / Ticket médio KPIs.
    os_concluidas_por_dia: list[tuple[str, int]]
    ticket_medio_por_dia: list[tuple[str, Decimal]]
    faturamento_por_status: dict[str, Decimal]
    total_despesas_mes: Decimal
    comissoes_mes: list[ComissaoItem]
    proximos_retornos: list[ProximoRetorno]
    periodo_inicio: datetime
    periodo_fim: datetime
    taxa_retorno: Decimal
    top_mecanico: TopMecanico | None = None
    mecanicos_ociosos: list[str] = []
