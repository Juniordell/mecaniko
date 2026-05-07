"""SQLAlchemy ORM table for pecas_estoque (inventory)."""

from datetime import datetime
from decimal import Decimal
from uuid import UUID

from sqlalchemy import Boolean, DateTime, Integer, Numeric, String
from sqlalchemy.orm import Mapped, mapped_column

from mecaniko.database import Base


class PecaEstoqueTable(Base):
    __tablename__ = "pecas_estoque"

    id: Mapped[UUID] = mapped_column(primary_key=True)
    oficina_id: Mapped[UUID]
    descricao: Mapped[str] = mapped_column(String(200))
    sku: Mapped[str | None] = mapped_column(String(60), nullable=True)
    marca: Mapped[str | None] = mapped_column(String(60), nullable=True)
    categoria: Mapped[str | None] = mapped_column(String(40), nullable=True)
    quantidade: Mapped[int] = mapped_column(Integer, default=0)
    quantidade_minima: Mapped[int] = mapped_column(Integer, default=0)
    valor_compra: Mapped[Decimal | None] = mapped_column(Numeric(10, 2), nullable=True)
    valor_venda: Mapped[Decimal | None] = mapped_column(Numeric(10, 2), nullable=True)
    fornecedor_id: Mapped[UUID | None] = mapped_column(nullable=True)
    ativo: Mapped[bool] = mapped_column(Boolean, default=True)
    criado_em: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    atualizado_em: Mapped[datetime] = mapped_column(DateTime(timezone=True))
