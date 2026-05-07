"""Audit logging — fire-and-forget helper that records who did what.

Usage from a route::

    await log_audit(
        session,
        user=user,                       # CurrentUser, may be None for system
        action="os.status_changed",
        target_type="os",
        target_id=str(os.id),
        meta={"from": "rascunho", "to": "em_andamento"},
    )

The session is the same AsyncSession the route is already using; we don't
open a new one because the audit row should be in the same transaction
as the action it describes (so a rollback drops both, keeping the log
consistent with state).
"""

from datetime import datetime, timezone
from typing import Any
from uuid import UUID, uuid4

from sqlalchemy.ext.asyncio import AsyncSession

from mecaniko.audit.db import AuditLogTable


async def log_audit(
    session: AsyncSession,
    *,
    oficina_id: UUID,
    action: str,
    user_id: UUID | None = None,
    user_email: str | None = None,
    user_role: str | None = None,
    target_type: str | None = None,
    target_id: str | None = None,
    meta: dict[str, Any] | None = None,
) -> None:
    row = AuditLogTable(
        id=uuid4(),
        oficina_id=oficina_id,
        user_id=user_id,
        user_email=user_email,
        user_role=user_role,
        action=action,
        target_type=target_type,
        target_id=target_id,
        meta=meta,
        criado_em=datetime.now(timezone.utc),
    )
    session.add(row)


async def log_from_oficina(
    session: AsyncSession,
    oficina,
    *,
    action: str,
    target_type: str | None = None,
    target_id: str | None = None,
    meta: dict[str, Any] | None = None,
) -> None:
    """Convenience wrapper for routes that take Oficina instead of CurrentUser."""
    await log_audit(
        session,
        oficina_id=oficina.id,
        user_id=getattr(oficina, "user_id", None),
        user_email=getattr(oficina, "user_email", None),
        user_role=getattr(oficina, "user_role", None),
        action=action,
        target_type=target_type,
        target_id=target_id,
        meta=meta,
    )
