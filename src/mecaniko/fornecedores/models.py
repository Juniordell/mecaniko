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


class PedidoResponse(BaseModel):
    id: UUID
    os_id: UUID
    os_numero: str | None
    fornecedor_id: UUID | None
    fornecedor_nome: str
    fornecedor_whatsapp: str | None
    peca_descricao: str
    part_number: str | None
    valor: str
    quantidade: int
    status: str
    whatsapp_enviado_em: str | None
    criado_em: str
    wa_link: str | None = None


_PEDIDO_STATUS_PATTERN = r"^(aguardando_envio_manual|enviado_whatsapp|concluido|cancelado)$"


class AtualizarPedidoRequest(BaseModel):
    status: str = Field(..., pattern=_PEDIDO_STATUS_PATTERN)
