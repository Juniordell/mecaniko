"""SQLAlchemy ORM tables for ordens_servico, itens_os, and lembretes_revisao."""

from datetime import datetime
from decimal import Decimal
from uuid import UUID

from sqlalchemy import JSON, Boolean, DateTime, ForeignKey, Integer, Numeric, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from mecaniko.database import Base


class OSTable(Base):
    __tablename__ = "ordens_servico"

    id: Mapped[UUID] = mapped_column(primary_key=True)
    numero: Mapped[str] = mapped_column(String(20), unique=True, index=True)
    status: Mapped[str] = mapped_column(String(30), default="rascunho")
    criado_em: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    atualizado_em: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    oficina_id: Mapped[UUID]
    mecanico_id: Mapped[UUID | None] = mapped_column(nullable=True)
    veiculo_id: Mapped[UUID]
    fotos: Mapped[list] = mapped_column(JSON, default=list)
    voz_url: Mapped[str | None] = mapped_column(String(500), nullable=True)
    descricao_transcrita: Mapped[str | None] = mapped_column(Text, nullable=True)
    tipo_servico: Mapped[str | None] = mapped_column(String(30), nullable=True)
    descricao_estruturada: Mapped[str | None] = mapped_column(Text, nullable=True)
    total_mao_obra: Mapped[Decimal] = mapped_column(Numeric(10, 2), default=Decimal("0.00"))
    total_pecas: Mapped[Decimal] = mapped_column(Numeric(10, 2), default=Decimal("0.00"))
    desconto: Mapped[Decimal] = mapped_column(Numeric(10, 2), default=Decimal("0.00"))
    total: Mapped[Decimal] = mapped_column(Numeric(10, 2), default=Decimal("0.00"))
    quilometragem: Mapped[int | None] = mapped_column(Integer, nullable=True)
    token_aprovacao: Mapped[UUID | None] = mapped_column(nullable=True)
    token_expira_em: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    aprovado_em: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    # First time this OS transitioned to em_andamento. Used by the kanban
    # "aging" progress bar — stays fixed on first entry so it measures total
    # time the OS has been in execution, not just the latest segment.
    iniciado_em: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    assinatura_digital: Mapped[str | None] = mapped_column(String(200), nullable=True)
    ip_aprovacao: Mapped[str | None] = mapped_column(String(45), nullable=True)
    nfse_numero: Mapped[str | None] = mapped_column(String(50), nullable=True)
    nfse_pdf_url: Mapped[str | None] = mapped_column(String(500), nullable=True)
    nfse_emitida_em: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    # Twilio status tracking for the WhatsApp orçamento send. Updated by the
    # /api/webhooks/twilio/status route when Twilio fires status callbacks.
    whatsapp_message_sid: Mapped[str | None] = mapped_column(String(50), nullable=True, index=True)
    whatsapp_status: Mapped[str | None] = mapped_column(String(20), nullable=True)
    whatsapp_status_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True), nullable=True
    )
    itens: Mapped[list["ItemOSTable"]] = relationship(
        back_populates="os", cascade="all, delete-orphan"
    )


class ItemOSTable(Base):
    __tablename__ = "itens_os"

    id: Mapped[UUID] = mapped_column(primary_key=True)
    os_id: Mapped[UUID] = mapped_column(ForeignKey("ordens_servico.id"))
    descricao: Mapped[str] = mapped_column(String(200))
    tipo: Mapped[str] = mapped_column(String(10))
    quantidade: Mapped[Decimal] = mapped_column(Numeric(10, 2))
    valor_unitario: Mapped[Decimal] = mapped_column(Numeric(10, 2))
    valor_total: Mapped[Decimal] = mapped_column(Numeric(10, 2))
    aprovado: Mapped[bool | None] = mapped_column(nullable=True)
    garantia_meses: Mapped[int | None] = mapped_column(Integer, nullable=True)
    os: Mapped["OSTable"] = relationship(back_populates="itens")


class LembreteRevisaoTable(Base):
    __tablename__ = "lembretes_revisao"

    id: Mapped[UUID] = mapped_column(primary_key=True)
    os_id: Mapped[UUID] = mapped_column(ForeignKey("ordens_servico.id"))
    cliente_telefone: Mapped[str] = mapped_column(String(20))
    veiculo_descricao: Mapped[str] = mapped_column(String(120))
    dias: Mapped[int]
    enviar_em: Mapped[datetime] = mapped_column(DateTime(timezone=True), index=True)
    enviado: Mapped[bool] = mapped_column(Boolean, default=False)
    enviado_em: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    cancelado: Mapped[bool] = mapped_column(Boolean, default=False)
