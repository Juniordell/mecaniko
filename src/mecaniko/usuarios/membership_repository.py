"""Repository for usuario↔oficina memberships."""

from datetime import datetime, timezone
from uuid import UUID

from sqlalchemy import and_, select
from sqlalchemy.ext.asyncio import AsyncSession

from mecaniko.usuarios.membership_db import MembershipTable


class MembershipRepository:
    async def create(
        self,
        session: AsyncSession,
        *,
        user_id: UUID,
        oficina_id: UUID,
        role: str = "admin",
    ) -> MembershipTable:
        row = MembershipTable(
            user_id=user_id,
            oficina_id=oficina_id,
            role=role,
            criado_em=datetime.now(timezone.utc),
        )
        session.add(row)
        await session.commit()
        return row

    async def find(
        self, session: AsyncSession, user_id: UUID, oficina_id: UUID
    ) -> MembershipTable | None:
        result = await session.execute(
            select(MembershipTable).where(
                and_(
                    MembershipTable.user_id == user_id,
                    MembershipTable.oficina_id == oficina_id,
                )
            )
        )
        return result.scalar_one_or_none()

    async def list_by_user(
        self, session: AsyncSession, user_id: UUID
    ) -> list[MembershipTable]:
        result = await session.execute(
            select(MembershipTable).where(MembershipTable.user_id == user_id)
        )
        return list(result.scalars().all())

    async def list_by_oficina(
        self, session: AsyncSession, oficina_id: UUID
    ) -> list[MembershipTable]:
        result = await session.execute(
            select(MembershipTable).where(MembershipTable.oficina_id == oficina_id)
        )
        return list(result.scalars().all())

    async def delete(
        self, session: AsyncSession, user_id: UUID, oficina_id: UUID
    ) -> bool:
        row = await self.find(session, user_id, oficina_id)
        if row is None:
            return False
        await session.delete(row)
        await session.commit()
        return True
