from datetime import datetime
from uuid import UUID

from sqlalchemy import DateTime, String
from sqlalchemy.orm import Mapped, mapped_column

from mecaniko.database import Base


class NotificacaoTable(Base):
    __tablename__ = "notificacoes"

    id: Mapped[UUID] = mapped_column(primary_key=True)
    oficina_id: Mapped[UUID] = mapped_column(index=True)
    # 'os_aprovada' | 'chat_recebido' | 'lembrete_enviado' — free-form
    # string so new event types don't need a migration.
    tipo: Mapped[str] = mapped_column(String(40))
    titulo: Mapped[str] = mapped_column(String(200))
    corpo: Mapped[str | None] = mapped_column(String(500), nullable=True)
    # In-app destination, e.g. "/os/<id>" or "/chat".
    href: Mapped[str | None] = mapped_column(String(300), nullable=True)
    lida: Mapped[bool] = mapped_column(default=False, index=True)
    criado_em: Mapped[datetime] = mapped_column(DateTime(timezone=True), index=True)
