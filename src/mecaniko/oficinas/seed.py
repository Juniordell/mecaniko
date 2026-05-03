"""Seed script to create the pilot oficina row."""

from uuid import UUID

from passlib.context import CryptContext
from sqlalchemy.ext.asyncio import AsyncSession

from mecaniko.oficinas.repository import OficinasRepository

_PILOT_ID = UUID("00000000-0000-0000-0000-000000000001")
_PILOT_KEY = "pilot-secret-key"
_pwd_ctx = CryptContext(schemes=["bcrypt"], deprecated="auto")


async def seed_pilot_oficina(session: AsyncSession) -> None:
    repo = OficinasRepository()
    existing = await repo.find_by_id(session, _PILOT_ID)
    if existing is not None:
        return
    await repo.create(
        session,
        id=_PILOT_ID,
        nome="Oficina Piloto",
        email="piloto@mecaniko.com.br",
        senha_hash=_pwd_ctx.hash("senhavalida"),
        api_key=_PILOT_KEY,
    )
