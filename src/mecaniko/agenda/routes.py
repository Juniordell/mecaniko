"""FastAPI router for agenda."""

from datetime import datetime
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.ext.asyncio import AsyncSession

from mecaniko.agenda.models import (
    AgendamentoResponse,
    AtualizarAgendamentoRequest,
    CriarAgendamentoRequest,
)
from mecaniko.agenda.repository import AgendaRepository
from mecaniko.auth import Oficina, get_current_oficina
from mecaniko.database import get_session
from mecaniko.mecanicos.db import MecanicoTable

router = APIRouter(prefix="/api")


def _to_response(a, mecanico_nome: str | None = None) -> AgendamentoResponse:
    return AgendamentoResponse(
        id=a.id,
        titulo=a.titulo,
        data_inicio=a.data_inicio,
        duracao_minutos=a.duracao_minutos,
        descricao=a.descricao,
        status=a.status,
        cliente_id=a.cliente_id,
        veiculo_id=a.veiculo_id,
        mecanico_id=a.mecanico_id,
        os_id=a.os_id,
        cliente_nome=a.cliente_nome,
        cliente_telefone=a.cliente_telefone,
        veiculo_placa=a.veiculo_placa,
        mecanico_nome=mecanico_nome,
        criado_em=a.criado_em,
        atualizado_em=a.atualizado_em,
    )


async def _resolve_mecanico_names(
    session: AsyncSession, rows: list
) -> dict[UUID, str]:
    """Bulk-fetch mecanico names for response decoration."""
    from sqlalchemy import select as _select
    ids = {r.mecanico_id for r in rows if r.mecanico_id}
    if not ids:
        return {}
    result = await session.execute(
        _select(MecanicoTable).where(MecanicoTable.id.in_(ids))
    )
    return {m.id: m.nome for m in result.scalars()}


@router.post("/agenda", response_model=AgendamentoResponse, status_code=201)
async def criar_agendamento(
    body: CriarAgendamentoRequest,
    oficina: Oficina = Depends(get_current_oficina),
    session: AsyncSession = Depends(get_session),
) -> AgendamentoResponse:
    repo = AgendaRepository()
    row = await repo.create(
        session,
        oficina_id=oficina.id,
        titulo=body.titulo,
        data_inicio=body.data_inicio,
        duracao_minutos=body.duracao_minutos,
        descricao=body.descricao,
        cliente_id=body.cliente_id,
        veiculo_id=body.veiculo_id,
        mecanico_id=body.mecanico_id,
        os_id=body.os_id,
        cliente_nome=body.cliente_nome,
        cliente_telefone=body.cliente_telefone,
        veiculo_placa=body.veiculo_placa,
    )
    nomes = await _resolve_mecanico_names(session, [row])
    return _to_response(row, nomes.get(row.mecanico_id) if row.mecanico_id else None)


@router.get("/agenda", response_model=list[AgendamentoResponse])
async def listar_agendamentos(
    oficina: Oficina = Depends(get_current_oficina),
    session: AsyncSession = Depends(get_session),
    date_from: datetime | None = Query(default=None, alias="from"),
    date_to: datetime | None = Query(default=None, alias="to"),
) -> list[AgendamentoResponse]:
    repo = AgendaRepository()
    rows = await repo.list_by_oficina(
        session, oficina.id, date_from=date_from, date_to=date_to
    )
    nomes = await _resolve_mecanico_names(session, rows)
    return [
        _to_response(r, nomes.get(r.mecanico_id) if r.mecanico_id else None)
        for r in rows
    ]


@router.patch("/agenda/{agendamento_id}", response_model=AgendamentoResponse)
async def atualizar_agendamento(
    agendamento_id: UUID,
    body: AtualizarAgendamentoRequest,
    oficina: Oficina = Depends(get_current_oficina),
    session: AsyncSession = Depends(get_session),
) -> AgendamentoResponse:
    repo = AgendaRepository()
    existing = await repo.find_by_id(session, agendamento_id, oficina.id)
    if existing is None:
        raise HTTPException(status_code=404, detail="Agendamento não encontrado")
    fields = {k: v for k, v in body.model_dump(exclude_unset=True).items()}
    row = await repo.update(session, agendamento_id, **fields)
    if row is None:
        raise HTTPException(status_code=404, detail="Agendamento não encontrado")
    nomes = await _resolve_mecanico_names(session, [row])
    return _to_response(row, nomes.get(row.mecanico_id) if row.mecanico_id else None)


@router.delete("/agenda/{agendamento_id}", status_code=204)
async def deletar_agendamento(
    agendamento_id: UUID,
    oficina: Oficina = Depends(get_current_oficina),
    session: AsyncSession = Depends(get_session),
):
    repo = AgendaRepository()
    ok = await repo.delete(session, agendamento_id, oficina.id)
    if not ok:
        raise HTTPException(status_code=404, detail="Agendamento não encontrado")
