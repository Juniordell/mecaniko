"""API key auth for Mecaniko — pilot strategy: one bearer key per oficina."""

from uuid import UUID

from fastapi import HTTPException, Security, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

from mecaniko.config import get_settings

_security = HTTPBearer(auto_error=False)

_PILOT_KEY = "pilot-secret-key"
_PILOT_OFICINA_ID = UUID("00000000-0000-0000-0000-000000000001")


class Oficina:
    def __init__(
        self,
        id: UUID,
        nome: str = "Oficina Piloto",
        pix_key: str | None = None,
        cnpj: str | None = None,
    ):
        self.id = id
        self.nome = nome
        self.pix_key = pix_key
        self.cnpj = cnpj


async def get_current_oficina(
    credentials: HTTPAuthorizationCredentials | None = Security(_security),
) -> Oficina:
    if credentials is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Not authenticated",
        )
    if credentials.credentials != _PILOT_KEY:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid API key",
        )
    settings = get_settings()
    return Oficina(
        id=_PILOT_OFICINA_ID,
        pix_key=settings.pix_key,
        cnpj=settings.cnpj,
    )
