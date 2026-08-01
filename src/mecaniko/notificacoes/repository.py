from datetime import datetime, timezone
from typing import Any, cast
from uuid import UUID, uuid4

from sqlalchemy import CursorResult, func, select, update
from sqlalchemy.ext.asyncio import AsyncSession

from mecaniko.notificacoes.db import NotificacaoTable


class NotificacaoRepository:
    async def create(
        self,
        session: AsyncSession,
        oficina_id: UUID,
        *,
        tipo: str,
        titulo: str,
        corpo: str | None = None,
        href: str | None = None,
    ) -> NotificacaoTable:
        row = NotificacaoTable(
            id=uuid4(),
            oficina_id=oficina_id,
            tipo=tipo,
            titulo=titulo[:200],
            corpo=corpo[:500] if corpo else None,
            href=href,
            lida=False,
            criado_em=datetime.now(timezone.utc),
        )
        session.add(row)
        await session.flush()
        return row

    async def list_by_oficina(
        self,
        session: AsyncSession,
        oficina_id: UUID,
        *,
        limit: int = 30,
        apenas_nao_lidas: bool = False,
    ) -> list[NotificacaoTable]:
        stmt = (
            select(NotificacaoTable)
            .where(NotificacaoTable.oficina_id == oficina_id)
            .order_by(NotificacaoTable.criado_em.desc())
            .limit(limit)
        )
        if apenas_nao_lidas:
            stmt = stmt.where(NotificacaoTable.lida.is_(False))
        result = await session.execute(stmt)
        return list(result.scalars().all())

    async def count_unread(self, session: AsyncSession, oficina_id: UUID) -> int:
        stmt = (
            select(func.count())
            .select_from(NotificacaoTable)
            .where(
                NotificacaoTable.oficina_id == oficina_id,
                NotificacaoTable.lida.is_(False),
            )
        )
        return (await session.execute(stmt)).scalar_one()

    async def mark_read(
        self, session: AsyncSession, oficina_id: UUID, notificacao_id: UUID
    ) -> bool:
        """Tenant-scoped mark-as-read. Returns False when the id doesn't
        exist for this oficina (caller 404s — never leak cross-tenant)."""
        stmt = (
            update(NotificacaoTable)
            .where(
                NotificacaoTable.id == notificacao_id,
                NotificacaoTable.oficina_id == oficina_id,
            )
            .values(lida=True)
        )
        result = await session.execute(stmt)
        return (cast(CursorResult[Any], result).rowcount or 0) > 0

    async def mark_all_read(self, session: AsyncSession, oficina_id: UUID) -> int:
        stmt = (
            update(NotificacaoTable)
            .where(
                NotificacaoTable.oficina_id == oficina_id,
                NotificacaoTable.lida.is_(False),
            )
            .values(lida=True)
        )
        result = await session.execute(stmt)
        return cast(CursorResult[Any], result).rowcount or 0
