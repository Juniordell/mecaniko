"""In-app notifications: GET list + unread count, mark read, mark all."""

from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.ext.asyncio import AsyncSession

from mecaniko.auth import CurrentUser, get_current_user
from mecaniko.database import get_session
from mecaniko.notificacoes.models import Notificacao, NotificacoesResponse
from mecaniko.notificacoes.repository import NotificacaoRepository

router = APIRouter(prefix="/api/notificacoes", tags=["notificacoes"])


@router.get("", response_model=NotificacoesResponse)
async def list_notificacoes(
    apenas_nao_lidas: bool = Query(default=False),
    limit: int = Query(default=30, ge=1, le=100),
    user: CurrentUser = Depends(get_current_user),
    session: AsyncSession = Depends(get_session),
):
    repo = NotificacaoRepository()
    rows = await repo.list_by_oficina(
        session, user.oficina_id, limit=limit, apenas_nao_lidas=apenas_nao_lidas
    )
    nao_lidas = await repo.count_unread(session, user.oficina_id)
    return NotificacoesResponse(
        itens=[Notificacao.model_validate(r, from_attributes=True) for r in rows],
        nao_lidas=nao_lidas,
    )


@router.post("/{notificacao_id}/ler", status_code=204)
async def marcar_lida(
    notificacao_id: UUID,
    user: CurrentUser = Depends(get_current_user),
    session: AsyncSession = Depends(get_session),
):
    repo = NotificacaoRepository()
    ok = await repo.mark_read(session, user.oficina_id, notificacao_id)
    if not ok:
        raise HTTPException(status_code=404, detail="Notificação não encontrada")
    await session.commit()


@router.post("/ler-todas", status_code=204)
async def marcar_todas_lidas(
    user: CurrentUser = Depends(get_current_user),
    session: AsyncSession = Depends(get_session),
):
    repo = NotificacaoRepository()
    await repo.mark_all_read(session, user.oficina_id)
    await session.commit()
