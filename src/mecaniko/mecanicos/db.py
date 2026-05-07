"""SQLAlchemy ORM table for mecanicos."""

from decimal import Decimal
from uuid import UUID

from sqlalchemy import Boolean, Numeric, String
from sqlalchemy.orm import Mapped, mapped_column

from mecaniko.database import Base


class MecanicoTable(Base):
    __tablename__ = "mecanicos"

    id: Mapped[UUID] = mapped_column(primary_key=True)
    oficina_id: Mapped[UUID]
    nome: Mapped[str] = mapped_column(String(100))
    especialidade: Mapped[str | None] = mapped_column(String(60), nullable=True)
    ativo: Mapped[bool] = mapped_column(Boolean, default=True)
    comissao_pct: Mapped[Decimal | None] = mapped_column(Numeric(5, 2), nullable=True)
