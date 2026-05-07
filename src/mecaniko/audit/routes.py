"""GET /api/audit — admin-only timeline of write operations."""

from datetime import datetime

from fastapi import APIRouter, Depends, Query
from sqlalchemy.ext.asyncio import AsyncSession

from mecaniko.audit.models import AuditLogEntry
from mecaniko.audit.repository import AuditRepository
from mecaniko.auth import CurrentUser, require_admin
from mecaniko.database import get_session

router = APIRouter(prefix="/api/audit", tags=["audit"])


@router.get("", response_model=list[AuditLogEntry])
async def list_audit(
    limit: int = Query(default=100, ge=1, le=500),
    date_from: datetime | None = Query(default=None, alias="from"),
    action_prefix: str | None = Query(default=None),
    target_type: str | None = Query(default=None),
    target_id: str | None = Query(default=None),
    admin: CurrentUser = Depends(require_admin),
    session: AsyncSession = Depends(get_session),
):
    repo = AuditRepository()
    rows = await repo.list_by_oficina(
        session,
        admin.oficina_id,
        limit=limit,
        date_from=date_from,
        action_prefix=action_prefix,
        target_type=target_type,
        target_id=target_id,
    )
    return [
        AuditLogEntry(
            id=r.id,
            user_id=r.user_id,
            user_email=r.user_email,
            user_role=r.user_role,
            action=r.action,
            target_type=r.target_type,
            target_id=r.target_id,
            meta=r.meta,
            criado_em=r.criado_em,
        )
        for r in rows
    ]
