"""Endpoints for cross-tenant membership.

GET    /api/oficinas/me           — list of oficinas the current user can switch to
POST   /api/oficinas/memberships  — admin grants an existing user access to current oficina
DELETE /api/oficinas/memberships/{user_id} — admin revokes access for current oficina

This is the mechanism behind the "workspace switcher" in the sidebar.
"""

from typing import Literal
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, EmailStr
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from mecaniko.audit.service import log_audit
from mecaniko.auth import CurrentUser, get_current_user, require_admin
from mecaniko.database import get_session
from mecaniko.oficinas.db import OficinasTable
from mecaniko.usuarios.db import UsuariosTable
from mecaniko.usuarios.membership_repository import MembershipRepository

router = APIRouter(prefix="/api/oficinas", tags=["memberships"])


class WorkspaceEntry(BaseModel):
    oficina_id: UUID
    nome: str
    role: str
    is_default: bool


class MemberEntry(BaseModel):
    user_id: UUID
    nome: str
    email: str
    role: str
    # True when this is the user's *primary* oficina (created here); False
    # when they were granted access from elsewhere. The UI uses this to put
    # primary users in the main "Equipe" tab and guests in a separate list.
    is_primary: bool


class GrantMembershipRequest(BaseModel):
    email: EmailStr
    role: Literal["admin", "gerente", "mecanico", "recepcao"] = "mecanico"


@router.get("/me", response_model=list[WorkspaceEntry])
async def list_my_workspaces(
    user: CurrentUser = Depends(get_current_user),
    session: AsyncSession = Depends(get_session),
):
    repo = MembershipRepository()
    memberships = await repo.list_by_user(session, user.user_id)

    # Resolve oficina names in one go
    if not memberships:
        return []
    ids = [m.oficina_id for m in memberships]
    rows = (
        await session.execute(
            select(OficinasTable).where(OficinasTable.id.in_(ids))
        )
    ).scalars().all()
    name_by_id = {r.id: r.nome for r in rows}

    # The user's "default" oficina is whatever usuarios.oficina_id points to.
    default_id: UUID | None = None
    user_row = await session.get(UsuariosTable, user.user_id)
    if user_row is not None:
        default_id = user_row.oficina_id

    return [
        WorkspaceEntry(
            oficina_id=m.oficina_id,
            nome=name_by_id.get(m.oficina_id, "Oficina"),
            role=m.role,
            is_default=(default_id is not None and m.oficina_id == default_id),
        )
        for m in memberships
    ]


@router.get("/memberships", response_model=list[MemberEntry])
async def list_memberships(
    user: CurrentUser = Depends(get_current_user),
    session: AsyncSession = Depends(get_session),
):
    """List everyone with access to the current oficina.

    Includes users created here (`is_primary=True`) and users invited
    from another oficina (`is_primary=False`). The UsuariosTab is built
    around `usuarios.oficina_id == this`, so it naturally only shows the
    primary set — the EquipeTab membership panel uses this endpoint to
    surface the guest set too.
    """
    repo = MembershipRepository()
    memberships = await repo.list_by_oficina(session, user.oficina_id)
    if not memberships:
        return []

    user_ids = [m.user_id for m in memberships]
    rows = (
        await session.execute(
            select(UsuariosTable).where(UsuariosTable.id.in_(user_ids))
        )
    ).scalars().all()
    by_id = {r.id: r for r in rows}

    return [
        MemberEntry(
            user_id=m.user_id,
            nome=by_id[m.user_id].nome if m.user_id in by_id else "—",
            email=by_id[m.user_id].email if m.user_id in by_id else "—",
            role=m.role,
            is_primary=(
                m.user_id in by_id
                and by_id[m.user_id].oficina_id == user.oficina_id
            ),
        )
        for m in memberships
        if m.user_id in by_id
    ]


@router.post("/memberships", response_model=WorkspaceEntry, status_code=201)
async def grant_membership(
    body: GrantMembershipRequest,
    admin: CurrentUser = Depends(require_admin),
    session: AsyncSession = Depends(get_session),
):
    """Admin adds an existing usuario (by email) to the current oficina.

    The target user must already exist somewhere in the system. We deliberately
    don't create a user here — that path is /api/users POST. This endpoint only
    extends an existing user's reach.
    """
    target = (
        await session.execute(
            select(UsuariosTable).where(UsuariosTable.email == body.email.lower())
        )
    ).scalar_one_or_none()
    if target is None:
        raise HTTPException(
            status_code=404,
            detail="Nenhum usuário com esse email — peça para se cadastrar primeiro.",
        )

    repo = MembershipRepository()
    existing = await repo.find(session, target.id, admin.oficina_id)
    if existing is not None:
        raise HTTPException(status_code=409, detail="Usuário já é membro")

    await repo.create(
        session, user_id=target.id, oficina_id=admin.oficina_id, role=body.role
    )

    await log_audit(
        session,
        oficina_id=admin.oficina_id,
        user_id=admin.user_id,
        user_email=admin.email,
        user_role=admin.role,
        action="membership.granted",
        target_type="user",
        target_id=str(target.id),
        meta={"email": target.email, "role": body.role},
    )
    await session.commit()

    of_row = await session.get(OficinasTable, admin.oficina_id)
    return WorkspaceEntry(
        oficina_id=admin.oficina_id,
        nome=of_row.nome if of_row else "Oficina",
        role=body.role,
        is_default=False,
    )


@router.delete("/memberships/{user_id}", status_code=204)
async def revoke_membership(
    user_id: UUID,
    admin: CurrentUser = Depends(require_admin),
    session: AsyncSession = Depends(get_session),
):
    if str(user_id) == str(admin.user_id):
        raise HTTPException(
            status_code=400, detail="Você não pode remover a si mesmo da oficina"
        )
    repo = MembershipRepository()
    ok = await repo.delete(session, user_id, admin.oficina_id)
    if not ok:
        raise HTTPException(status_code=404, detail="Usuário não é membro")
    await log_audit(
        session,
        oficina_id=admin.oficina_id,
        user_id=admin.user_id,
        user_email=admin.email,
        user_role=admin.role,
        action="membership.revoked",
        target_type="user",
        target_id=str(user_id),
    )
    await session.commit()
