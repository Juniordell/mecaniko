"""Pydantic models for usuarios endpoints.

Roles:
- admin    : full access, manages users + financeiro + integrações + cadastros
- gerente  : ops + financeiro view, no user management or integrações
- mecanico : sees only OS, agenda, cotações; no financeiro / dashboard / cadastros
- recepcao : OS + clientes + agenda + pedidos; no financeiro / configurações
"""

from datetime import datetime
from typing import Literal
from uuid import UUID

from pydantic import BaseModel, EmailStr, Field

UserRole = Literal["admin", "gerente", "mecanico", "recepcao"]


class CriarUsuarioRequest(BaseModel):
    nome: str = Field(..., min_length=2, max_length=120)
    email: EmailStr
    # Min 8 everywhere — signup, admin-invite, and reset must agree, or the
    # weakest path (an invited staff account) sets the floor for an attacker.
    senha: str = Field(..., min_length=8, max_length=72)
    role: UserRole = "mecanico"


class AtualizarUsuarioRequest(BaseModel):
    nome: str | None = Field(None, min_length=2, max_length=120)
    role: UserRole | None = None
    ativo: bool | None = None


class TrocarSenhaUsuarioRequest(BaseModel):
    nova_senha: str = Field(..., min_length=8, max_length=72)


class UsuarioResponse(BaseModel):
    id: UUID
    nome: str
    email: str
    role: UserRole
    ativo: bool
    criado_em: datetime


class UsuarioComChaveResponse(UsuarioResponse):
    """Returned only on create or after explicit regenerate. Never on list."""

    api_key: str
