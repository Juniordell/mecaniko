"""Repository class for Mecanico ORM operations."""

from decimal import Decimal
from uuid import UUID, uuid4

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from mecaniko.mecanicos.db import MecanicoTable


class MecanicoRepository:
    async def create(
        self,
        session: AsyncSession,
        *,
        oficina_id: UUID,
        nome: str,
        especialidade: str | None,
        comissao_pct: Decimal | None = None,
    ) -> MecanicoTable:
        row = MecanicoTable(
            id=uuid4(),
            oficina_id=oficina_id,
            nome=nome,
            especialidade=especialidade,
            ativo=True,
            comissao_pct=comissao_pct,
        )
        session.add(row)
        await session.commit()
        await session.refresh(row)
        return row

    async def list_by_oficina(
        self, session: AsyncSession, oficina_id: UUID
    ) -> list[MecanicoTable]:
        result = await session.execute(
            select(MecanicoTable).where(MecanicoTable.oficina_id == oficina_id)
        )
        return list(result.scalars().all())

    async def find_by_id(
        self, session: AsyncSession, mecanico_id: UUID
    ) -> MecanicoTable | None:
        return await session.get(MecanicoTable, mecanico_id)

    async def update(
        self, session: AsyncSession, mecanico_id: UUID, **fields
    ) -> MecanicoTable:
        row = await session.get(MecanicoTable, mecanico_id)
        if row is None:
            raise ValueError(f"Mecanico {mecanico_id} not found")
        for key, value in fields.items():
            setattr(row, key, value)
        await session.commit()
        await session.refresh(row)
        return row
