from datetime import datetime, timezone
from uuid import UUID

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from mecaniko.oficinas.db import OficinasTable


class OficinasRepository:
    async def create(
        self,
        session: AsyncSession,
        *,
        id: UUID,
        nome: str,
        email: str,
        senha_hash: str,
        api_key: str,
    ) -> OficinasTable:
        row = OficinasTable(
            id=id,
            nome=nome,
            email=email,
            senha_hash=senha_hash,
            api_key=api_key,
            pix_key=None,
            cnpj=None,
            criado_em=datetime.now(timezone.utc),
        )
        session.add(row)
        await session.commit()
        await session.refresh(row)
        return row

    async def find_by_email(
        self, session: AsyncSession, email: str
    ) -> OficinasTable | None:
        result = await session.execute(
            select(OficinasTable).where(OficinasTable.email == email)
        )
        return result.scalar_one_or_none()

    async def find_by_api_key(
        self, session: AsyncSession, api_key: str
    ) -> OficinasTable | None:
        result = await session.execute(
            select(OficinasTable).where(OficinasTable.api_key == api_key)
        )
        return result.scalar_one_or_none()

    async def find_by_id(
        self, session: AsyncSession, oficina_id: UUID
    ) -> OficinasTable | None:
        return await session.get(OficinasTable, oficina_id)

    async def update(
        self, session: AsyncSession, oficina_id: UUID, **fields
    ) -> OficinasTable:
        row = await session.get(OficinasTable, oficina_id)
        if row is None:
            raise ValueError(f"Oficina {oficina_id} not found")
        for key, value in fields.items():
            setattr(row, key, value)
        await session.commit()
        await session.refresh(row)
        return row
