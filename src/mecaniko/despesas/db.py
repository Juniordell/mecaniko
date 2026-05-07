"""SQLAlchemy ORM table for despesas (caixa do dia)."""

from datetime import datetime
from decimal import Decimal
from uuid import UUID

from sqlalchemy import DateTime, Numeric, String
from sqlalchemy.orm import Mapped, mapped_column

from mecaniko.database import Base


class DespesaTable(Base):
    __tablename__ = "despesas"

    id: Mapped[UUID] = mapped_column(primary_key=True)
    oficina_id: Mapped[UUID]
    descricao: Mapped[str] = mapped_column(String(200))
    valor: Mapped[Decimal] = mapped_column(Numeric(10, 2))
    categoria: Mapped[str | None] = mapped_column(String(40), nullable=True)
    criado_em: Mapped[datetime] = mapped_column(DateTime(timezone=True))
