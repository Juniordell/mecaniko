from datetime import datetime
from uuid import UUID

from sqlalchemy import DateTime, String
from sqlalchemy.orm import Mapped, mapped_column

from mecaniko.database import Base


class OficinasTable(Base):
    __tablename__ = "oficinas"
    id: Mapped[UUID] = mapped_column(primary_key=True)
    nome: Mapped[str] = mapped_column(String(100))
    email: Mapped[str] = mapped_column(String(200), unique=True, index=True)
    senha_hash: Mapped[str] = mapped_column(String(200))
    # Holds a SHA-256 hex digest (64 chars), not the raw key. See auth.hash_api_key.
    api_key: Mapped[str] = mapped_column(String(64), unique=True, index=True)
    pix_key: Mapped[str | None] = mapped_column(String(100), nullable=True)
    cnpj: Mapped[str | None] = mapped_column(String(20), nullable=True)
    nfse_provider: Mapped[str | None] = mapped_column(String(50), nullable=True)
    inscricao_municipal: Mapped[str | None] = mapped_column(String(20), nullable=True)
    municipio_codigo_ibge: Mapped[str | None] = mapped_column(String(10), nullable=True)
    endereco: Mapped[str | None] = mapped_column(String(200), nullable=True)
    cidade: Mapped[str | None] = mapped_column(String(100), nullable=True)
    estado: Mapped[str | None] = mapped_column(String(2), nullable=True)
    cep: Mapped[str | None] = mapped_column(String(9), nullable=True)
    logo_url: Mapped[str | None] = mapped_column(String(500), nullable=True)
    onboarding_completed_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True), nullable=True
    )
    horario_inicio: Mapped[str | None] = mapped_column(String(5), nullable=True)
    horario_fim: Mapped[str | None] = mapped_column(String(5), nullable=True)
    dias_funcionamento: Mapped[str | None] = mapped_column(String(20), nullable=True)
    criado_em: Mapped[datetime] = mapped_column(DateTime(timezone=True))
