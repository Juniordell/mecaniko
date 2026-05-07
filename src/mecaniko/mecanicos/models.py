"""Pydantic models for mecanicos endpoints."""

from decimal import Decimal
from uuid import UUID

from pydantic import BaseModel, Field


class CriarMecanicoRequest(BaseModel):
    nome: str = Field(..., min_length=2, max_length=100)
    especialidade: str | None = Field(None, max_length=60)
    comissao_pct: Decimal | None = Field(None, ge=0, le=100, decimal_places=2)


class MecanicoResponse(BaseModel):
    id: UUID
    nome: str
    especialidade: str | None
    ativo: bool
    comissao_pct: Decimal | None = None


class AtribuirMecanicoRequest(BaseModel):
    mecanico_id: UUID | None


class AtualizarMecanicoRequest(BaseModel):
    nome: str | None = Field(None, min_length=2, max_length=100)
    especialidade: str | None = None
    ativo: bool | None = None
    comissao_pct: Decimal | None = Field(None, ge=0, le=100, decimal_places=2)
