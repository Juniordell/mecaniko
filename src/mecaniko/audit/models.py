"""Pydantic models for audit log endpoints."""

from datetime import datetime
from uuid import UUID

from pydantic import BaseModel


class AuditLogEntry(BaseModel):
    id: UUID
    user_id: UUID | None
    user_email: str | None
    user_role: str | None
    action: str
    target_type: str | None
    target_id: str | None
    meta: dict | None
    criado_em: datetime
