"""API key auth for Mecaniko — validates Bearer token against the oficinas table."""

from uuid import UUID

from fastapi import Depends, HTTPException, Request, Security, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from mecaniko.database import get_session
from mecaniko.oficinas.db import OficinasTable

_security = HTTPBearer(auto_error=False)

# Kept for backwards-compat with tests and seed that still reference the pilot key
_PILOT_KEY = "pilot-secret-key"
_PILOT_OFICINA_ID = UUID("00000000-0000-0000-0000-000000000001")


class Oficina:
    def __init__(
        self,
        id: UUID,
        nome: str = "Oficina Piloto",
        pix_key: str | None = None,
        cnpj: str | None = None,
        inscricao_municipal: str | None = None,
        municipio_codigo_ibge: str | None = None,
    ):
        self.id = id
        self.nome = nome
        self.pix_key = pix_key
        self.cnpj = cnpj
        self.inscricao_municipal = inscricao_municipal
        self.municipio_codigo_ibge = municipio_codigo_ibge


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
    result = await session.execute(
        select(OficinasTable).where(OficinasTable.api_key == key)
    )
    row = result.scalar_one_or_none()
    if row is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid API key",
        )
    return Oficina(
        id=row.id,
        nome=row.nome,
        pix_key=row.pix_key,
        cnpj=row.cnpj,
        inscricao_municipal=getattr(row, "inscricao_municipal", None),
        municipio_codigo_ibge=getattr(row, "municipio_codigo_ibge", None),
    )
