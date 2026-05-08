"""Repository for Usuario ORM operations."""

from datetime import datetime, timezone
from uuid import UUID, uuid4

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from mecaniko.usuarios.db import UsuariosTable


class UsuariosRepository:
    async def create(
        self,
        session: AsyncSession,
        *,
        oficina_id: UUID,
        nome: str,
        email: str,
        senha_hash: str,
        api_key: str,
        role: str = "mecanico",
    ) -> UsuariosTable:
        row = UsuariosTable(
            id=uuid4(),
            oficina_id=oficina_id,
            nome=nome,
            email=email,
            senha_hash=senha_hash,
            api_key=api_key,
            role=role,
            ativo=True,
            criado_em=datetime.now(timezone.utc),
        )
        session.add(row)
        await session.commit()
        await session.refresh(row)
        return row

    async def find_by_id(
        self, session: AsyncSession, user_id: UUID, oficina_id: UUID
    ) -> UsuariosTable | None:
        row = await session.get(UsuariosTable, user_id)
        if row is None or str(row.oficina_id) != str(oficina_id):
            return None
        return row

    async def find_by_id_global(
        self, session: AsyncSession, user_id: UUID
    ) -> UsuariosTable | None:
        """Find without tenant scope. Reserved for un-authenticated flows
        (password reset) where there's no oficina context yet.
        """
        return await session.get(UsuariosTable, user_id)

    async def find_by_email(
        self, session: AsyncSession, email: str
    ) -> UsuariosTable | None:
        result = await session.execute(
            select(UsuariosTable).where(UsuariosTable.email == email)
        )
        return result.scalar_one_or_none()

    async def find_by_api_key(
        self, session: AsyncSession, api_key: str
    ) -> UsuariosTable | None:
        result = await session.execute(
            select(UsuariosTable).where(UsuariosTable.api_key == api_key)
        )
        return result.scalar_one_or_none()

    async def list_by_oficina(
        self, session: AsyncSession, oficina_id: UUID
    ) -> list[UsuariosTable]:
        result = await session.execute(
            select(UsuariosTable)
            .where(UsuariosTable.oficina_id == oficina_id)
            .order_by(UsuariosTable.criado_em.asc())
        )
        return list(result.scalars().all())

    async def update(
        self, session: AsyncSession, user_id: UUID, oficina_id: UUID, **fields
    ) -> UsuariosTable | None:
        row = await session.get(UsuariosTable, user_id)
        if row is None or str(row.oficina_id) != str(oficina_id):
            return None
        for key, value in fields.items():
            setattr(row, key, value)
        await session.commit()
        await session.refresh(row)
        return row

    async def delete(
        self, session: AsyncSession, user_id: UUID, oficina_id: UUID
    ) -> bool:
        row = await session.get(UsuariosTable, user_id)
        if row is None or str(row.oficina_id) != str(oficina_id):
            return False
        await session.delete(row)
        await session.commit()
        return True
