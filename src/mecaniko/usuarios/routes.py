"""FastAPI router for /api/users — admin-only team management."""

from uuid import UUID, uuid4

from fastapi import APIRouter, Depends, HTTPException
from passlib.context import CryptContext
from sqlalchemy.ext.asyncio import AsyncSession

from mecaniko.audit.service import log_audit
from mecaniko.auth import CurrentUser, get_current_user, hash_api_key, require_admin
from mecaniko.database import get_session
from mecaniko.usuarios.membership_repository import MembershipRepository
from mecaniko.usuarios.models import (
    AtualizarUsuarioRequest,
    CriarUsuarioRequest,
    TrocarSenhaUsuarioRequest,
    UsuarioComChaveResponse,
    UsuarioResponse,
)
from mecaniko.usuarios.repository import UsuariosRepository

router = APIRouter(prefix="/api/users", tags=["users"])

_pwd_ctx = CryptContext(schemes=["bcrypt"], deprecated="auto")


def _public(row) -> UsuarioResponse:
    return UsuarioResponse(
        id=row.id,
        nome=row.nome,
        email=row.email,
        role=row.role,
        ativo=row.ativo,
        criado_em=row.criado_em,
    )


def _public_with_key(row, api_key: str) -> UsuarioComChaveResponse:
    # api_key is the PLAINTEXT key, passed explicitly — row.api_key holds only
    # the SHA-256 digest and must never be returned to the client.
    return UsuarioComChaveResponse(
        id=row.id,
        nome=row.nome,
        email=row.email,
        role=row.role,
        ativo=row.ativo,
        criado_em=row.criado_em,
        api_key=api_key,
    )


@router.get("", response_model=list[UsuarioResponse])
async def list_users(
    user: CurrentUser = Depends(get_current_user),
    session: AsyncSession = Depends(get_session),
):
    repo = UsuariosRepository()
    rows = await repo.list_by_oficina(session, user.oficina_id)
    return [_public(r) for r in rows]


@router.post("", response_model=UsuarioComChaveResponse, status_code=201)
async def create_user(
    body: CriarUsuarioRequest,
    admin: CurrentUser = Depends(require_admin),
    session: AsyncSession = Depends(get_session),
):
    repo = UsuariosRepository()
    existing = await repo.find_by_email(session, body.email.lower())
    if existing is not None:
        raise HTTPException(status_code=409, detail="Email já cadastrado")
    api_key = str(uuid4())
    row = await repo.create(
        session,
        oficina_id=admin.oficina_id,
        nome=body.nome,
        email=body.email.lower(),
        senha_hash=_pwd_ctx.hash(body.senha),
        api_key=hash_api_key(api_key),
        role=body.role,
    )
    # Membership row mirrors the create so this new user can immediately be
    # resolved through X-Oficina-Id.
    await MembershipRepository().create(
        session,
        user_id=row.id,
        oficina_id=admin.oficina_id,
        role=body.role,
    )
    await log_audit(
        session,
        oficina_id=admin.oficina_id,
        user_id=admin.user_id,
        user_email=admin.email,
        user_role=admin.role,
        action="user.created",
        target_type="user",
        target_id=str(row.id),
        meta={"email": row.email, "role": row.role},
    )
    await session.commit()
    return _public_with_key(row, api_key)


@router.patch("/{user_id}", response_model=UsuarioResponse)
async def update_user(
    user_id: UUID,
    body: AtualizarUsuarioRequest,
    admin: CurrentUser = Depends(require_admin),
    session: AsyncSession = Depends(get_session),
):
    repo = UsuariosRepository()
    fields = {k: v for k, v in body.model_dump(exclude_none=True).items()}
    if str(user_id) == str(admin.user_id) and fields.get("ativo") is False:
        raise HTTPException(status_code=400, detail="Você não pode desativar a si mesmo")
    if str(user_id) == str(admin.user_id) and fields.get("role") not in (None, "admin"):
        raise HTTPException(status_code=400, detail="Você não pode rebaixar a si mesmo")
    row = await repo.update(session, user_id, admin.oficina_id, **fields)
    if row is None:
        raise HTTPException(status_code=404, detail="Usuário não encontrado")
    await log_audit(
        session,
        oficina_id=admin.oficina_id,
        user_id=admin.user_id,
        user_email=admin.email,
        user_role=admin.role,
        action="user.updated",
        target_type="user",
        target_id=str(row.id),
        meta={"changed": fields, "email": row.email},
    )
    await session.commit()
    return _public(row)


@router.post("/{user_id}/password", status_code=204)
async def reset_user_password(
    user_id: UUID,
    body: TrocarSenhaUsuarioRequest,
    admin: CurrentUser = Depends(require_admin),
    session: AsyncSession = Depends(get_session),
):
    repo = UsuariosRepository()
    target = await repo.find_by_id(session, user_id, admin.oficina_id)
    if target is None:
        raise HTTPException(status_code=404, detail="Usuário não encontrado")
    await repo.update(
        session,
        user_id,
        admin.oficina_id,
        senha_hash=_pwd_ctx.hash(body.nova_senha),
    )


@router.post("/{user_id}/regenerate-key", response_model=UsuarioComChaveResponse)
async def regenerate_user_key(
    user_id: UUID,
    admin: CurrentUser = Depends(require_admin),
    session: AsyncSession = Depends(get_session),
):
    repo = UsuariosRepository()
    api_key = str(uuid4())
    row = await repo.update(
        session, user_id, admin.oficina_id, api_key=hash_api_key(api_key)
    )
    if row is None:
        raise HTTPException(status_code=404, detail="Usuário não encontrado")
    await log_audit(
        session,
        oficina_id=admin.oficina_id,
        user_id=admin.user_id,
        user_email=admin.email,
        user_role=admin.role,
        action="user.key_regenerated",
        target_type="user",
        target_id=str(row.id),
        meta={"email": row.email},
    )
    await session.commit()
    return _public_with_key(row, api_key)


@router.delete("/{user_id}", status_code=204)
async def delete_user(
    user_id: UUID,
    admin: CurrentUser = Depends(require_admin),
    session: AsyncSession = Depends(get_session),
):
    if str(user_id) == str(admin.user_id):
        raise HTTPException(status_code=400, detail="Você não pode excluir a si mesmo")
    repo = UsuariosRepository()
    target = await repo.find_by_id(session, user_id, admin.oficina_id)
    ok = await repo.delete(session, user_id, admin.oficina_id)
    if not ok:
        raise HTTPException(status_code=404, detail="Usuário não encontrado")
    await log_audit(
        session,
        oficina_id=admin.oficina_id,
        user_id=admin.user_id,
        user_email=admin.email,
        user_role=admin.role,
        action="user.deleted",
        target_type="user",
        target_id=str(user_id),
        meta={"email": target.email if target else None},
    )
    await session.commit()
