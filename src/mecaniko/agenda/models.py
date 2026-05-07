"""Pydantic models for agenda endpoints."""

from datetime import datetime
from typing import Literal
from uuid import UUID

from pydantic import BaseModel, Field


AgendamentoStatus = Literal[
    "agendado", "confirmado", "concluido", "cancelado", "faltou"
]


class CriarAgendamentoRequest(BaseModel):
    titulo: str = Field(..., min_length=2, max_length=200)
    data_inicio: datetime
    duracao_minutos: int = Field(default=60, ge=15, le=480)
    descricao: str | None = None
    cliente_id: UUID | None = None
    veiculo_id: UUID | None = None
    mecanico_id: UUID | None = None
    os_id: UUID | None = None
    cliente_nome: str | None = Field(None, max_length=120)
    cliente_telefone: str | None = Field(None, max_length=20)
    veiculo_placa: str | None = Field(None, max_length=8)


class AtualizarAgendamentoRequest(BaseModel):
    titulo: str | None = Field(None, min_length=2, max_length=200)
    data_inicio: datetime | None = None
    duracao_minutos: int | None = Field(None, ge=15, le=480)
    descricao: str | None = None
    cliente_id: UUID | None = None
    veiculo_id: UUID | None = None
    mecanico_id: UUID | None = None
    os_id: UUID | None = None
    status: AgendamentoStatus | None = None
    cliente_nome: str | None = None
    cliente_telefone: str | None = None
    veiculo_placa: str | None = None


class AgendamentoResponse(BaseModel):
    id: UUID
    titulo: str
    data_inicio: datetime
    duracao_minutos: int
    descricao: str | None
    status: str
    cliente_id: UUID | None
    veiculo_id: UUID | None
    mecanico_id: UUID | None
    os_id: UUID | None
    cliente_nome: str | None
    cliente_telefone: str | None
    veiculo_placa: str | None
    mecanico_nome: str | None = None
    criado_em: datetime
    atualizado_em: datetime
