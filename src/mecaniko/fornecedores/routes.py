"""FastAPI router for fornecedores CRUD."""

from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession

from mecaniko.auth import Oficina, get_current_oficina
from mecaniko.database import get_session
from mecaniko.fornecedores.models import (
    AtualizarFornecedorRequest,
    CriarFornecedorRequest,
    FornecedorResponse,
)
from mecaniko.fornecedores.repository import FornecedoresRepository

router = APIRouter(prefix="/api")


def _to_response(r) -> FornecedorResponse:
    return FornecedorResponse(
        id=r.id,
        nome=r.nome,
        whatsapp=r.whatsapp,
        especialidade=r.especialidade,
        ativo=r.ativo,
    )


@router.post("/fornecedores", response_model=FornecedorResponse, status_code=201)
async def criar_fornecedor(
    body: CriarFornecedorRequest,
    oficina: Oficina = Depends(get_current_oficina),
    session: AsyncSession = Depends(get_session),
) -> FornecedorResponse:
    repo = FornecedoresRepository()
    row = await repo.create(
        session,
        oficina_id=oficina.id,
        nome=body.nome,
        whatsapp=body.whatsapp,
        especialidade=body.especialidade,
    )
    return _to_response(row)


@router.get("/fornecedores", response_model=list[FornecedorResponse])
async def listar_fornecedores(
    only_active: bool = False,
    oficina: Oficina = Depends(get_current_oficina),
    session: AsyncSession = Depends(get_session),
) -> list[FornecedorResponse]:
    repo = FornecedoresRepository()
    rows = await repo.list_by_oficina(session, oficina.id, only_active=only_active)
    return [_to_response(r) for r in rows]


@router.patch("/fornecedores/{fornecedor_id}", response_model=FornecedorResponse)
async def atualizar_fornecedor(
    fornecedor_id: UUID,
    body: AtualizarFornecedorRequest,
    oficina: Oficina = Depends(get_current_oficina),
    session: AsyncSession = Depends(get_session),
) -> FornecedorResponse:
    repo = FornecedoresRepository()
    row = await repo.find_by_id(session, fornecedor_id)
    if row is None or str(row.oficina_id) != str(oficina.id):
        raise HTTPException(status_code=404, detail="Fornecedor não encontrado")
    fields = {k: v for k, v in body.model_dump(exclude_unset=True).items()}
    row = await repo.update(session, fornecedor_id, **fields)
    return _to_response(row)
