"""FastAPI router for estoque (inventory)."""

from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.ext.asyncio import AsyncSession

from mecaniko.auth import Oficina, get_current_oficina
from mecaniko.database import get_session
from mecaniko.estoque.models import (
    AtualizarPecaRequest,
    CriarPecaRequest,
    MovimentoEstoqueRequest,
    PecaResponse,
)
from mecaniko.estoque.repository import EstoqueRepository

router = APIRouter(prefix="/api")


def _to_response(p) -> PecaResponse:
    estoque_baixo = p.quantidade_minima > 0 and p.quantidade <= p.quantidade_minima
    return PecaResponse(
        id=p.id,
        descricao=p.descricao,
        sku=p.sku,
        marca=p.marca,
        categoria=p.categoria,
        quantidade=p.quantidade,
        quantidade_minima=p.quantidade_minima,
        valor_compra=p.valor_compra,
        valor_venda=p.valor_venda,
        fornecedor_id=p.fornecedor_id,
        ativo=p.ativo,
        criado_em=p.criado_em,
        atualizado_em=p.atualizado_em,
        estoque_baixo=estoque_baixo,
    )


@router.post("/estoque", response_model=PecaResponse, status_code=201)
async def criar_peca(
    body: CriarPecaRequest,
    oficina: Oficina = Depends(get_current_oficina),
    session: AsyncSession = Depends(get_session),
) -> PecaResponse:
    repo = EstoqueRepository()
    row = await repo.create(
        session,
        oficina_id=oficina.id,
        descricao=body.descricao,
        sku=body.sku,
        marca=body.marca,
        categoria=body.categoria,
        quantidade=body.quantidade,
        quantidade_minima=body.quantidade_minima,
        valor_compra=body.valor_compra,
        valor_venda=body.valor_venda,
        fornecedor_id=body.fornecedor_id,
    )
    return _to_response(row)


@router.get("/estoque", response_model=list[PecaResponse])
async def listar_estoque(
    oficina: Oficina = Depends(get_current_oficina),
    session: AsyncSession = Depends(get_session),
    apenas_ativos: bool = Query(default=True),
    apenas_baixo: bool = Query(default=False),
    categoria: str | None = Query(default=None),
) -> list[PecaResponse]:
    repo = EstoqueRepository()
    rows = await repo.list_by_oficina(
        session,
        oficina.id,
        apenas_ativos=apenas_ativos,
        apenas_baixo=apenas_baixo,
        categoria=categoria,
    )
    return [_to_response(r) for r in rows]


@router.patch("/estoque/{peca_id}", response_model=PecaResponse)
async def atualizar_peca(
    peca_id: UUID,
    body: AtualizarPecaRequest,
    oficina: Oficina = Depends(get_current_oficina),
    session: AsyncSession = Depends(get_session),
) -> PecaResponse:
    repo = EstoqueRepository()
    existing = await repo.find_by_id(session, peca_id, oficina.id)
    if existing is None:
        raise HTTPException(status_code=404, detail="Peça não encontrada")
    fields = {k: v for k, v in body.model_dump(exclude_unset=True).items()}
    row = await repo.update(session, peca_id, **fields)
    if row is None:
        raise HTTPException(status_code=404, detail="Peça não encontrada")
    return _to_response(row)


@router.post("/estoque/{peca_id}/movimento", response_model=PecaResponse)
async def movimento_estoque(
    peca_id: UUID,
    body: MovimentoEstoqueRequest,
    oficina: Oficina = Depends(get_current_oficina),
    session: AsyncSession = Depends(get_session),
) -> PecaResponse:
    repo = EstoqueRepository()
    existing = await repo.find_by_id(session, peca_id, oficina.id)
    if existing is None:
        raise HTTPException(status_code=404, detail="Peça não encontrada")
    row = await repo.adjust_quantidade(session, peca_id, body.delta)
    if row is None:
        raise HTTPException(status_code=404, detail="Peça não encontrada")
    return _to_response(row)


@router.delete("/estoque/{peca_id}", status_code=204)
async def deletar_peca(
    peca_id: UUID,
    oficina: Oficina = Depends(get_current_oficina),
    session: AsyncSession = Depends(get_session),
):
    repo = EstoqueRepository()
    ok = await repo.delete(session, peca_id, oficina.id)
    if not ok:
        raise HTTPException(status_code=404, detail="Peça não encontrada")
