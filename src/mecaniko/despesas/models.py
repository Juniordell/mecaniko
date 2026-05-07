"""Pydantic models for despesas endpoints."""

from datetime import datetime
from decimal import Decimal
from typing import Literal
from uuid import UUID

from pydantic import BaseModel, Field


CATEGORIAS = Literal[
    "fornecedor",
    "salario",
    "aluguel",
    "energia",
    "agua",
    "internet",
    "marketing",
    "manutencao",
    "outros",
]


class CriarDespesaRequest(BaseModel):
    descricao: str = Field(..., min_length=2, max_length=200)
    valor: Decimal = Field(..., gt=0, decimal_places=2)
    categoria: CATEGORIAS | None = None


class DespesaResponse(BaseModel):
    id: UUID
    descricao: str
    valor: Decimal
    categoria: str | None
    criado_em: datetime
