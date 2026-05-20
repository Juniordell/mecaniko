from datetime import datetime
from decimal import Decimal
from enum import Enum
from typing import Literal
from uuid import UUID, uuid4

from pydantic import BaseModel, Field


class LembreteRevisao(BaseModel):
    id: UUID = Field(default_factory=uuid4)
    os_id: UUID
    cliente_telefone: str
    veiculo_descricao: str
    dias: Literal[30, 60, 90]
    enviar_em: datetime
    enviado: bool = False
    enviado_em: datetime | None = None


class LembreteResponse(BaseModel):
    id: UUID
    os_id: UUID
    dias: Literal[30, 60, 90]
    enviar_em: datetime
    enviado: bool
    enviado_em: datetime | None
    cancelado: bool
    veiculo_descricao: str


class OSStatus(str, Enum):
    RASCUNHO = "rascunho"
    AGUARDANDO_APROVACAO = "aguardando_aprovacao"
    APROVADA = "aprovada"
    EM_ANDAMENTO = "em_andamento"
    CONCLUIDA = "concluida"
    PAGO = "pago"
    CANCELADA = "cancelada"


class TipoServico(str, Enum):
    MOTOR = "motor"
    FREIOS = "freios"
    SUSPENSAO = "suspensao"
    ELETRICA = "eletrica"
    FUNILARIA = "funilaria"
    PREVENTIVA = "preventiva"
    OUTROS = "outros"


class ItemOS(BaseModel):
    id: UUID = Field(default_factory=uuid4)
    descricao: str = Field(..., min_length=3, max_length=200)
    tipo: Literal["mao_obra", "peca"]
    quantidade: Decimal = Field(..., gt=0, decimal_places=2)
    valor_unitario: Decimal = Field(..., ge=0, decimal_places=2)
    valor_total: Decimal = Field(..., ge=0, decimal_places=2)
    aprovado: bool | None = None
    garantia_meses: int | None = Field(default=None, ge=0, le=120)


class OrdemServico(BaseModel):
    id: UUID = Field(default_factory=uuid4)
    numero: str
    status: OSStatus = OSStatus.RASCUNHO
    criado_em: datetime
    atualizado_em: datetime
    oficina_id: UUID
    mecanico_id: UUID
    veiculo_id: UUID
    fotos: list[str] = Field(default_factory=list)
    voz_url: str | None = None
    descricao_transcrita: str | None = None
    tipo_servico: TipoServico | None = None
    descricao_estruturada: str | None = None
    itens: list[ItemOS] = Field(default_factory=list)
    quilometragem: int | None = None
    total_mao_obra: Decimal = Decimal("0.00")
    total_pecas: Decimal = Decimal("0.00")
    desconto: Decimal = Decimal("0.00")
    total: Decimal = Decimal("0.00")
    token_aprovacao: UUID | None = None
    token_expira_em: datetime | None = None
    aprovado_em: datetime | None = None
    iniciado_em: datetime | None = None
    assinatura_digital: str | None = None
    ip_aprovacao: str | None = None


class CriarOSRequest(BaseModel):
    telefone_cliente: str
    placa: str
    marca: str
    modelo: str
    ano: int
    cor: str | None = None
    quilometragem: int | None = Field(default=None, ge=0, le=2_000_000)
    nome_cliente: str | None = None
    descricao: str | None = None


class AtualizarDescontoRequest(BaseModel):
    desconto: Decimal = Field(..., ge=0, decimal_places=2)


class AprovacaoPublicView(BaseModel):
    os_numero: str
    veiculo_placa: str
    veiculo_marca: str
    veiculo_modelo: str
    veiculo_ano: int
    descricao: str
    tipo_servico: TipoServico | None
    itens: list[ItemOS]
    total: Decimal
    oficina_nome: str
    oficina_telefone: str
    expira_em: datetime


class AprovarOSRequest(BaseModel):
    itens_aprovados: list[UUID]
    assinatura_digital: str = Field(..., min_length=2)


class AdicionarItemRequest(BaseModel):
    descricao: str = Field(..., min_length=3, max_length=200)
    tipo: Literal["mao_obra", "peca"]
    quantidade: Decimal = Field(..., gt=0, decimal_places=2)
    valor_unitario: Decimal = Field(..., ge=0, decimal_places=2)
    garantia_meses: int | None = Field(default=None, ge=0, le=120)


AtualizarItemRequest = AdicionarItemRequest


class PixResponse(BaseModel):
    pix_copia_cola: str
    qr_image_base64: str
    valor: Decimal
    os_numero: str


class CotacaoResult(BaseModel):
    supplier_name: str
    part_description: str
    part_number: str
    price: Decimal
    availability: str


class CotacaoResponse(BaseModel):
    query: str
    os_id: str
    results: list[CotacaoResult]


class PedirRequest(BaseModel):
    part_number: str
    supplier_name: str
    part_description: str
    price: Decimal = Field(..., ge=0)
    quantidade: int = Field(default=1, ge=1)
    fornecedor_id: str | None = None
    fornecedor_whatsapp: str | None = None
    salvar_fornecedor: bool = False


class PedirResponse(BaseModel):
    pedido_id: str
    status: Literal["enviado_whatsapp", "aguardando_envio_manual", "solicitado"]
    fornecedor_whatsapp: str | None = None
    wa_link: str | None = None
