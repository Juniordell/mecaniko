"""FastAPI router for Mecanico endpoints."""

from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from mecaniko.auth import Oficina, get_current_oficina
from mecaniko.mecanicos.models import CriarMecanicoRequest, MecanicoResponse
from mecaniko.mecanicos.repository import MecanicoRepository
from mecaniko.os.routes import get_session

router = APIRouter(prefix="/api")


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
    )
    return MecanicoResponse(
        id=row.id,
        nome=row.nome,
        especialidade=row.especialidade,
        ativo=row.ativo,
    )


@router.get("/mecanicos", response_model=list[MecanicoResponse])
async def listar_mecanicos(
    oficina: Oficina = Depends(get_current_oficina),
    session: AsyncSession = Depends(get_session),
) -> list[MecanicoResponse]:
    repo = MecanicoRepository()
    rows = await repo.list_by_oficina(session, oficina.id)
    return [
        MecanicoResponse(
            id=r.id,
            nome=r.nome,
            especialidade=r.especialidade,
            ativo=r.ativo,
        )
        for r in rows
    ]
