"""API key auth for Mecaniko.

The Bearer token is resolved against the `usuarios` table first (post-015).
For deployments that ran the schema-only DDL but skipped the backfill (or for
seed fixtures that never inserted into usuarios), we fall back to looking up
the legacy api_key on the oficinas row directly. In that case the caller is
treated as an admin user named after the oficina.
"""

from uuid import UUID

from fastapi import Depends, HTTPException, Security, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from mecaniko.database import get_session
from mecaniko.oficinas.db import OficinasTable
from mecaniko.usuarios.db import UsuariosTable

_security = HTTPBearer(auto_error=False)

# Kept for backwards-compat with tests and seed that still reference the pilot key
_PILOT_KEY = "pilot-secret-key"
_PILOT_OFICINA_ID = UUID("00000000-0000-0000-0000-000000000001")


class CurrentUser:
    """Auth context — the user making the request, plus their tenant."""

    def __init__(
        self,
        *,
        user_id: UUID,
        oficina_id: UUID,
        nome: str,
        email: str,
        role: str,
    ):
        self.id = user_id
        self.user_id = user_id
        self.oficina_id = oficina_id
        self.nome = nome
        self.email = email
        self.role = role

    @property
    def is_admin(self) -> bool:
        return self.role == "admin"


class Oficina:
    """Tenant context, lazily filled from oficina row when routes need it."""

    def __init__(
        self,
        id: UUID,
        nome: str = "Oficina Piloto",
        pix_key: str | None = None,
        cnpj: str | None = None,
        inscricao_municipal: str | None = None,
        municipio_codigo_ibge: str | None = None,
        user_id: UUID | None = None,
        user_role: str = "admin",
        user_email: str | None = None,
    ):
        self.id = id
        self.nome = nome
        self.pix_key = pix_key
        self.cnpj = cnpj
        self.inscricao_municipal = inscricao_municipal
        self.municipio_codigo_ibge = municipio_codigo_ibge
        self.user_id = user_id
        self.user_role = user_role
        self.user_email = user_email


async def _resolve_oficina(session: AsyncSession, oficina_id: UUID) -> OficinasTable | None:
    return await session.get(OficinasTable, oficina_id)


async def get_current_oficina(
    credentials: HTTPAuthorizationCredentials | None = Security(_security),
    session: AsyncSession = Depends(get_session),
) -> Oficina:
    if credentials is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Not authenticated",
        )
    key = credentials.credentials

    user_row = (
        await session.execute(
            select(UsuariosTable).where(UsuariosTable.api_key == key)
        )
    ).scalar_one_or_none()

    if user_row is not None:
        if not user_row.ativo:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Usuário inativo",
            )
        oficina_row = await _resolve_oficina(session, user_row.oficina_id)
        if oficina_row is None:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Oficina não encontrada",
            )
        return Oficina(
            id=oficina_row.id,
            nome=oficina_row.nome,
            pix_key=oficina_row.pix_key,
            cnpj=oficina_row.cnpj,
            inscricao_municipal=getattr(oficina_row, "inscricao_municipal", None),
            municipio_codigo_ibge=getattr(oficina_row, "municipio_codigo_ibge", None),
            user_id=user_row.id,
            user_role=user_row.role,
            user_email=user_row.email,
        )

    # Legacy fallback: token belongs directly to an oficina row.
    of_row = (
        await session.execute(
            select(OficinasTable).where(OficinasTable.api_key == key)
        )
    ).scalar_one_or_none()
    if of_row is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid API key",
        )
    return Oficina(
        id=of_row.id,
        nome=of_row.nome,
        pix_key=of_row.pix_key,
        cnpj=of_row.cnpj,
        inscricao_municipal=getattr(of_row, "inscricao_municipal", None),
        municipio_codigo_ibge=getattr(of_row, "municipio_codigo_ibge", None),
        user_id=None,
        user_role="admin",
    )


async def get_current_user(
    oficina: Oficina = Depends(get_current_oficina),
    session: AsyncSession = Depends(get_session),
) -> CurrentUser:
    if oficina.user_id is None:
        # Legacy oficina-only auth — synthesize a user record so the rest of
        # the app can rely on user_id being present.
        return CurrentUser(
            user_id=oficina.id,
            oficina_id=oficina.id,
            nome=oficina.nome,
            email="",
            role="admin",
        )
    user = await session.get(UsuariosTable, oficina.user_id)
    if user is None:
        raise HTTPException(status_code=401, detail="Usuário não encontrado")
    return CurrentUser(
        user_id=user.id,
        oficina_id=user.oficina_id,
        nome=user.nome,
        email=user.email,
        role=user.role,
    )


def require_admin(user: CurrentUser = Depends(get_current_user)) -> CurrentUser:
    if not user.is_admin:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Acesso restrito a administradores",
        )
    return user
