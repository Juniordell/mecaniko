"""FastAPI router for despesas (caixa do dia)."""

from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.ext.asyncio import AsyncSession

from mecaniko.auth import Oficina, get_current_oficina
from mecaniko.database import get_session
from mecaniko.despesas.models import (
    CriarDespesaRequest,
    DespesaResponse,
)
from mecaniko.despesas.repository import DespesaRepository

router = APIRouter(prefix="/api")


def _to_response(d) -> DespesaResponse:
    return DespesaResponse(
        id=d.id,
        descricao=d.descricao,
        valor=d.valor,
        categoria=d.categoria,
        criado_em=d.criado_em,
    )


@router.post("/despesas", response_model=DespesaResponse, status_code=201)
async def criar_despesa(
    body: CriarDespesaRequest,
    oficina: Oficina = Depends(get_current_oficina),
    session: AsyncSession = Depends(get_session),
) -> DespesaResponse:
    repo = DespesaRepository()
    row = await repo.create(
        session,
        oficina_id=oficina.id,
        descricao=body.descricao,
        valor=body.valor,
        categoria=body.categoria,
    )
    return _to_response(row)


@router.get("/despesas", response_model=list[DespesaResponse])
async def listar_despesas(
    oficina: Oficina = Depends(get_current_oficina),
    session: AsyncSession = Depends(get_session),
    since_days: int | None = Query(
        default=None,
        ge=1,
        le=365,
        description="Filter by criado_em >= now - since_days",
    ),
) -> list[DespesaResponse]:
    repo = DespesaRepository()
    since = None
    if since_days is not None:
        from datetime import datetime, timedelta, timezone
        since = datetime.now(timezone.utc) - timedelta(days=since_days)
    rows = await repo.list_by_oficina(session, oficina.id, since=since)
    return [_to_response(r) for r in rows]


@router.delete("/despesas/{despesa_id}", status_code=204)
async def deletar_despesa(
    despesa_id: UUID,
    oficina: Oficina = Depends(get_current_oficina),
    session: AsyncSession = Depends(get_session),
):
    repo = DespesaRepository()
    ok = await repo.delete(session, despesa_id, oficina.id)
    if not ok:
        raise HTTPException(status_code=404, detail="Despesa não encontrada")
