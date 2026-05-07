"""Read-side queries for audit log."""

from datetime import datetime
from uuid import UUID

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from mecaniko.audit.db import AuditLogTable


class AuditRepository:
    async def list_by_oficina(
        self,
        session: AsyncSession,
        oficina_id: UUID,
        *,
        limit: int = 100,
        date_from: datetime | None = None,
        action_prefix: str | None = None,
        target_type: str | None = None,
        target_id: str | None = None,
    ) -> list[AuditLogTable]:
        stmt = (
            select(AuditLogTable)
            .where(AuditLogTable.oficina_id == oficina_id)
            .order_by(AuditLogTable.criado_em.desc())
            .limit(limit)
        )
        if date_from is not None:
            stmt = stmt.where(AuditLogTable.criado_em >= date_from)
        if action_prefix:
            stmt = stmt.where(AuditLogTable.action.like(f"{action_prefix}%"))
        if target_type:
            stmt = stmt.where(AuditLogTable.target_type == target_type)
        if target_id:
            stmt = stmt.where(AuditLogTable.target_id == target_id)
        result = await session.execute(stmt)
        return list(result.scalars().all())
