import re
from datetime import datetime
from decimal import Decimal
from uuid import UUID, uuid4

from pydantic import BaseModel, Field, field_validator


class Cliente(BaseModel):
    id: UUID = Field(default_factory=uuid4)
    nome: str = Field(..., min_length=2, max_length=120)
    telefone: str
    email: str | None = None
    oficina_id: UUID

    @field_validator("telefone")
    @classmethod
    def validar_telefone(cls, v: str) -> str:
        if not re.match(r"^\+55\d{10,11}$", v):
            raise ValueError("Telefone deve estar no formato E.164: +5511999999999")
        return v


class Veiculo(BaseModel):
    id: UUID = Field(default_factory=uuid4)
    placa: str
    marca: str = Field(..., min_length=1, max_length=50)
    modelo: str = Field(..., min_length=1, max_length=80)
    ano: int = Field(..., ge=1950, le=2030)
    cor: str | None = None
    cliente_id: UUID
    oficina_id: UUID

    @field_validator("placa")
    @classmethod
    def validar_placa(cls, v: str) -> str:
        v = v.upper().replace("-", "").replace(" ", "")
        if not re.match(r"^[A-Z]{3}\d{4}$|^[A-Z]{3}\d[A-Z]\d{2}$", v):
            raise ValueError("Placa inválida. Use ABC-1234 ou ABC1D23.")
        return v


class AtualizarClienteRequest(BaseModel):
    nome: str | None = Field(None, min_length=2, max_length=120)
    telefone: str | None = None
    email: str | None = None

    @field_validator("telefone")
    @classmethod
    def validar_telefone(cls, v: str | None) -> str | None:
        if v is None:
            return None
        if not re.match(r"^\+55\d{10,11}$", v):
            raise ValueError("Telefone deve estar no formato E.164: +5511999999999")
        return v


class CriarClienteRequest(BaseModel):
    nome: str = Field(..., min_length=2, max_length=120)
    telefone: str
    email: str | None = None

    @field_validator("telefone")
    @classmethod
    def validar_telefone(cls, v: str) -> str:
        if not re.match(r"^\+55\d{10,11}$", v):
            raise ValueError("Telefone deve estar no formato E.164: +5511999999999")
        return v


class CriarVeiculoRequest(BaseModel):
    placa: str
    marca: str = Field(..., min_length=1, max_length=50)
    modelo: str = Field(..., min_length=1, max_length=80)
    ano: int = Field(..., ge=1950, le=2030)
    cor: str | None = None
    cliente_id: UUID


class OSResumo(BaseModel):
    id: UUID
    numero: str
    status: str
    tipo_servico: str | None
    descricao_estruturada: str | None
    total: Decimal
    criado_em: datetime
    aprovado_em: datetime | None


class VeiculoHistoricoResponse(BaseModel):
    id: UUID
    placa: str
    marca: str
    modelo: str
    ano: int
    cor: str | None
    cliente_id: UUID
    cliente_nome: str
    cliente_telefone: str
    total_visitas: int
    ultima_visita: datetime | None
    historico: list[OSResumo]


class VeiculoResumo(BaseModel):
    id: UUID
    placa: str
    marca: str
    modelo: str
    ano: int
    total_os: int
    ultima_visita: datetime | None


class ClienteListItem(BaseModel):
    id: UUID
    nome: str
    telefone: str
    email: str | None
    total_veiculos: int
    total_os: int
    ultima_visita: datetime | None
    dias_desde_ultima_visita: int | None


class ClienteDetalheResponse(BaseModel):
    id: UUID
    nome: str
    telefone: str
    email: str | None
    dias_desde_ultima_visita: int | None
    veiculos: list[VeiculoResumo]
