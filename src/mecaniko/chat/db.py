from datetime import datetime
from uuid import UUID

from sqlalchemy import DateTime, String, Text
from sqlalchemy.orm import Mapped, mapped_column

from mecaniko.database import Base


class ChatMessageTable(Base):
    __tablename__ = "chat_messages"

    id: Mapped[UUID] = mapped_column(primary_key=True)
    oficina_id: Mapped[UUID] = mapped_column(index=True)
    cliente_id: Mapped[UUID] = mapped_column(index=True)
    direction: Mapped[str] = mapped_column(String(10))
    body: Mapped[str] = mapped_column(Text)
    message_sid: Mapped[str | None] = mapped_column(String(50), nullable=True, unique=True)
    status: Mapped[str | None] = mapped_column(String(20), nullable=True)
    status_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True), nullable=True
    )
    # Optional link to OS that triggered the send (orçamento, lembrete, etc).
    os_id: Mapped[UUID | None] = mapped_column(nullable=True)
    template_name: Mapped[str | None] = mapped_column(String(60), nullable=True)
    sent_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    read_by_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True), nullable=True
    )
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
