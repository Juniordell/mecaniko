"""FastAPI router for Mecanico endpoints."""

from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession

from mecaniko.auth import Oficina, get_current_oficina
from mecaniko.mecanicos.models import (
    AtualizarMecanicoRequest,
    CriarMecanicoRequest,
    MecanicoResponse,
)
from mecaniko.mecanicos.repository import MecanicoRepository
from mecaniko.os.routes import get_session

router = APIRouter(prefix="/api")


def _to_response(r) -> MecanicoResponse:
    return MecanicoResponse(
        id=r.id,
        nome=r.nome,
        especialidade=r.especialidade,
        ativo=r.ativo,
        comissao_pct=r.comissao_pct,
    )


@router.post("/mecanicos", response_model=MecanicoResponse, status_code=201)
async def criar_mecanico(
    body: CriarMecanicoRequest,
    oficina: Oficina = Depends(get_current_oficina),
    session: AsyncSession = Depends(get_session),
) -> MecanicoResponse:
    repo = MecanicoRepository()
    row = await repo.create(
        session,
        oficina_id=oficina.id,
        nome=body.nome,
        especialidade=body.especialidade,
        comissao_pct=body.comissao_pct,
    )
    return _to_response(row)


@router.get("/mecanicos", response_model=list[MecanicoResponse])
async def listar_mecanicos(
    oficina: Oficina = Depends(get_current_oficina),
    session: AsyncSession = Depends(get_session),
) -> list[MecanicoResponse]:
    repo = MecanicoRepository()
    rows = await repo.list_by_oficina(session, oficina.id)
    return [_to_response(r) for r in rows]


@router.patch("/mecanicos/{mecanico_id}", response_model=MecanicoResponse)
async def atualizar_mecanico(
    mecanico_id: UUID,
    body: AtualizarMecanicoRequest,
    oficina: Oficina = Depends(get_current_oficina),
    session: AsyncSession = Depends(get_session),
) -> MecanicoResponse:
    repo = MecanicoRepository()
    row = await repo.find_by_id(session, mecanico_id)
    if row is None or str(row.oficina_id) != str(oficina.id):
        raise HTTPException(status_code=404, detail="Mecânico não encontrado")
    fields = {k: v for k, v in body.model_dump(exclude_unset=True).items()}
    row = await repo.update(session, mecanico_id, **fields)
    return _to_response(row)
