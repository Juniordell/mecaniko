"""ORM tables for fornecedores and pedidos_pecas."""

from datetime import datetime
from decimal import Decimal
from uuid import UUID

from sqlalchemy import Boolean, DateTime, Integer, Numeric, String
from sqlalchemy.orm import Mapped, mapped_column

from mecaniko.database import Base


class FornecedoresTable(Base):
    __tablename__ = "fornecedores"

    id: Mapped[UUID] = mapped_column(primary_key=True)
    oficina_id: Mapped[UUID] = mapped_column(index=True)
    nome: Mapped[str] = mapped_column(String(120))
    whatsapp: Mapped[str | None] = mapped_column(String(20), nullable=True)
    especialidade: Mapped[str | None] = mapped_column(String(80), nullable=True)
    ativo: Mapped[bool] = mapped_column(Boolean, default=True)
    criado_em: Mapped[datetime] = mapped_column(DateTime(timezone=True))


class PedidoPecaTable(Base):
    __tablename__ = "pedidos_pecas"

    id: Mapped[UUID] = mapped_column(primary_key=True)
    oficina_id: Mapped[UUID] = mapped_column(index=True)
    os_id: Mapped[UUID] = mapped_column(index=True)
    fornecedor_id: Mapped[UUID | None] = mapped_column(nullable=True)
    fornecedor_nome: Mapped[str] = mapped_column(String(120))
    fornecedor_whatsapp: Mapped[str | None] = mapped_column(String(20), nullable=True)
    peca_descricao: Mapped[str] = mapped_column(String(500))
    part_number: Mapped[str | None] = mapped_column(String(120), nullable=True)
    valor: Mapped[Decimal] = mapped_column(Numeric(10, 2), default=Decimal("0"))
    quantidade: Mapped[int] = mapped_column(Integer, default=1)
    status: Mapped[str] = mapped_column(String(40))
    whatsapp_enviado_em: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True), nullable=True
    )
    criado_em: Mapped[datetime] = mapped_column(DateTime(timezone=True))
