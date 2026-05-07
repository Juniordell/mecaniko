"""SQLAlchemy ORM table for agendamentos."""

from datetime import datetime
from uuid import UUID

from sqlalchemy import DateTime, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column

from mecaniko.database import Base


class AgendamentoTable(Base):
    __tablename__ = "agendamentos"

    id: Mapped[UUID] = mapped_column(primary_key=True)
    oficina_id: Mapped[UUID]
    cliente_id: Mapped[UUID | None] = mapped_column(nullable=True)
    veiculo_id: Mapped[UUID | None] = mapped_column(nullable=True)
    mecanico_id: Mapped[UUID | None] = mapped_column(nullable=True)
    os_id: Mapped[UUID | None] = mapped_column(nullable=True)
    data_inicio: Mapped[datetime] = mapped_column(DateTime(timezone=True), index=True)
    duracao_minutos: Mapped[int] = mapped_column(Integer, default=60)
    titulo: Mapped[str] = mapped_column(String(200))
    descricao: Mapped[str | None] = mapped_column(Text, nullable=True)
    status: Mapped[str] = mapped_column(String(20), default="agendado")
    cliente_nome: Mapped[str | None] = mapped_column(String(120), nullable=True)
    cliente_telefone: Mapped[str | None] = mapped_column(String(20), nullable=True)
    veiculo_placa: Mapped[str | None] = mapped_column(String(8), nullable=True)
    criado_em: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    atualizado_em: Mapped[datetime] = mapped_column(DateTime(timezone=True))
