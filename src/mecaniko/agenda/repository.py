"""Repository for Agendamento ORM operations."""

from datetime import datetime, timezone
from uuid import UUID, uuid4

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from mecaniko.agenda.db import AgendamentoTable


class AgendaRepository:
    async def create(
        self,
        session: AsyncSession,
        *,
        oficina_id: UUID,
        titulo: str,
        data_inicio: datetime,
        duracao_minutos: int = 60,
        descricao: str | None = None,
        cliente_id: UUID | None = None,
        veiculo_id: UUID | None = None,
        mecanico_id: UUID | None = None,
        os_id: UUID | None = None,
        cliente_nome: str | None = None,
        cliente_telefone: str | None = None,
        veiculo_placa: str | None = None,
    ) -> AgendamentoTable:
        now = datetime.now(timezone.utc)
        row = AgendamentoTable(
            id=uuid4(),
            oficina_id=oficina_id,
            titulo=titulo,
            data_inicio=data_inicio,
            duracao_minutos=duracao_minutos,
            descricao=descricao,
            status="agendado",
            cliente_id=cliente_id,
            veiculo_id=veiculo_id,
            mecanico_id=mecanico_id,
            os_id=os_id,
            cliente_nome=cliente_nome,
            cliente_telefone=cliente_telefone,
            veiculo_placa=veiculo_placa,
            criado_em=now,
            atualizado_em=now,
        )
        session.add(row)
        await session.commit()
        await session.refresh(row)
        return row

    async def list_by_oficina(
        self,
        session: AsyncSession,
        oficina_id: UUID,
        *,
        date_from: datetime | None = None,
        date_to: datetime | None = None,
    ) -> list[AgendamentoTable]:
        stmt = (
            select(AgendamentoTable)
            .where(AgendamentoTable.oficina_id == oficina_id)
            .order_by(AgendamentoTable.data_inicio.asc())
        )
        if date_from is not None:
            stmt = stmt.where(AgendamentoTable.data_inicio >= date_from)
        if date_to is not None:
            stmt = stmt.where(AgendamentoTable.data_inicio < date_to)
        result = await session.execute(stmt)
        return list(result.scalars().all())

    async def find_by_id(
        self, session: AsyncSession, agendamento_id: UUID, oficina_id: UUID
    ) -> AgendamentoTable | None:
        row = await session.get(AgendamentoTable, agendamento_id)
        if row is None or str(row.oficina_id) != str(oficina_id):
            return None
        return row

    async def update(
        self, session: AsyncSession, agendamento_id: UUID, **fields
    ) -> AgendamentoTable | None:
        row = await session.get(AgendamentoTable, agendamento_id)
        if row is None:
            return None
        for key, value in fields.items():
            setattr(row, key, value)
        row.atualizado_em = datetime.now(timezone.utc)
        await session.commit()
        await session.refresh(row)
        return row

    async def delete(
        self, session: AsyncSession, agendamento_id: UUID, oficina_id: UUID
    ) -> bool:
        row = await session.get(AgendamentoTable, agendamento_id)
        if row is None or str(row.oficina_id) != str(oficina_id):
            return False
        await session.delete(row)
        await session.commit()
        return True
