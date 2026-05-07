"""Pydantic models for estoque endpoints."""

from datetime import datetime
from decimal import Decimal
from typing import Literal
from uuid import UUID

from pydantic import BaseModel, Field


CATEGORIA = Literal[
    "filtro",
    "freio",
    "motor",
    "suspensao",
    "eletrica",
    "fluido",
    "embreagem",
    "arrefecimento",
    "rodas",
    "outros",
]


class CriarPecaRequest(BaseModel):
    descricao: str = Field(..., min_length=2, max_length=200)
    sku: str | None = Field(None, max_length=60)
    marca: str | None = Field(None, max_length=60)
    categoria: CATEGORIA | None = None
    quantidade: int = Field(default=0, ge=0)
    quantidade_minima: int = Field(default=0, ge=0)
    valor_compra: Decimal | None = Field(None, ge=0, decimal_places=2)
    valor_venda: Decimal | None = Field(None, ge=0, decimal_places=2)
    fornecedor_id: UUID | None = None


class AtualizarPecaRequest(BaseModel):
    descricao: str | None = Field(None, min_length=2, max_length=200)
    sku: str | None = Field(None, max_length=60)
    marca: str | None = Field(None, max_length=60)
    categoria: CATEGORIA | None = None
    quantidade_minima: int | None = Field(None, ge=0)
    valor_compra: Decimal | None = Field(None, ge=0, decimal_places=2)
    valor_venda: Decimal | None = Field(None, ge=0, decimal_places=2)
    fornecedor_id: UUID | None = None
    ativo: bool | None = None


class MovimentoEstoqueRequest(BaseModel):
    """delta > 0 = entrada (compra/devolução); delta < 0 = saída (venda/uso)."""
    delta: int = Field(..., description="Quantidade a somar (positiva ou negativa)")


class PecaResponse(BaseModel):
    id: UUID
    descricao: str
    sku: str | None
    marca: str | None
    categoria: str | None
    quantidade: int
    quantidade_minima: int
    valor_compra: Decimal | None
    valor_venda: Decimal | None
    fornecedor_id: UUID | None
    ativo: bool
    criado_em: datetime
    atualizado_em: datetime
    estoque_baixo: bool = False
