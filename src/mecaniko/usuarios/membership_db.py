from datetime import datetime
from uuid import UUID

from sqlalchemy import DateTime, String
from sqlalchemy.orm import Mapped, mapped_column

from mecaniko.database import Base


class MembershipTable(Base):
    __tablename__ = "usuarios_oficinas"
    user_id: Mapped[UUID] = mapped_column(primary_key=True)
    oficina_id: Mapped[UUID] = mapped_column(primary_key=True)
    role: Mapped[str] = mapped_column(String(20), default="admin")
    criado_em: Mapped[datetime] = mapped_column(DateTime(timezone=True))
