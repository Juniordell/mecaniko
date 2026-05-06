"""Pydantic models for fornecedores."""

from uuid import UUID

from pydantic import BaseModel, Field


class FornecedorBase(BaseModel):
    nome: str = Field(..., min_length=2, max_length=120)
    whatsapp: str | None = Field(None, max_length=20)
    especialidade: str | None = Field(None, max_length=80)


class CriarFornecedorRequest(FornecedorBase):
    pass


class AtualizarFornecedorRequest(BaseModel):
    nome: str | None = Field(None, min_length=2, max_length=120)
    whatsapp: str | None = None
    especialidade: str | None = None
    ativo: bool | None = None


class FornecedorResponse(BaseModel):
    id: UUID
    nome: str
    whatsapp: str | None
    especialidade: str | None
    ativo: bool
