"""SQLAlchemy ORM tables for clientes and veiculos."""

from uuid import UUID

from sqlalchemy import ForeignKey, Integer, String
from sqlalchemy.orm import Mapped, mapped_column, relationship

from mecaniko.database import Base


class ClienteTable(Base):
    __tablename__ = "clientes"

    id: Mapped[UUID] = mapped_column(primary_key=True)
    nome: Mapped[str] = mapped_column(String(120))
    telefone: Mapped[str] = mapped_column(String(20))
    email: Mapped[str | None] = mapped_column(String(200), nullable=True)
    oficina_id: Mapped[UUID]
    veiculos: Mapped[list["VeiculoTable"]] = relationship(back_populates="cliente")


class VeiculoTable(Base):
    __tablename__ = "veiculos"

    id: Mapped[UUID] = mapped_column(primary_key=True)
    placa: Mapped[str] = mapped_column(String(8), index=True)
    marca: Mapped[str] = mapped_column(String(50))
    modelo: Mapped[str] = mapped_column(String(80))
    ano: Mapped[int] = mapped_column(Integer)
    cor: Mapped[str | None] = mapped_column(String(30), nullable=True)
    cliente_id: Mapped[UUID] = mapped_column(ForeignKey("clientes.id"))
    oficina_id: Mapped[UUID]
    cliente: Mapped["ClienteTable"] = relationship(back_populates="veiculos")
