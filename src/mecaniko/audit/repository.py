"""Read-side queries for audit log."""

from datetime import datetime
from typing import Any, cast
from uuid import UUID

from sqlalchemy import CursorResult, delete, select
from sqlalchemy.ext.asyncio import AsyncSession

from mecaniko.audit.db import AuditLogTable


class AuditRepository:
    async def delete_older_than(
        self,
        session: AsyncSession,
        cutoff: datetime,
    ) -> int:
        """Hard-delete audit entries older than *cutoff*. Returns row count.

        Called by the nightly retention cron. Hard delete is fine: entries
        carry user_email + user_role snapshots; we want them gone after
        retention, not soft-deleted with PII intact.
        """
        result = await session.execute(
            delete(AuditLogTable).where(AuditLogTable.criado_em < cutoff)
        )
        await session.commit()
        # session.execute() is typed Result; DML returns CursorResult at
        # runtime, which is where .rowcount lives.
        return cast(CursorResult[Any], result).rowcount or 0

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
