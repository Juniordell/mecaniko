"""Repository class for Despesa ORM operations."""

from datetime import datetime, timezone
from decimal import Decimal
from uuid import UUID, uuid4

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from mecaniko.despesas.db import DespesaTable


class DespesaRepository:
    async def create(
        self,
        session: AsyncSession,
        *,
        oficina_id: UUID,
        descricao: str,
        valor: Decimal,
        categoria: str | None,
    ) -> DespesaTable:
        row = DespesaTable(
            id=uuid4(),
            oficina_id=oficina_id,
            descricao=descricao,
            valor=valor,
            categoria=categoria,
            criado_em=datetime.now(timezone.utc),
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
        since: datetime | None = None,
    ) -> list[DespesaTable]:
        stmt = (
            select(DespesaTable)
            .where(DespesaTable.oficina_id == oficina_id)
            .order_by(DespesaTable.criado_em.desc())
        )
        if since is not None:
            stmt = stmt.where(DespesaTable.criado_em >= since)
        result = await session.execute(stmt)
        return list(result.scalars().all())

    async def delete(
        self, session: AsyncSession, despesa_id: UUID, oficina_id: UUID
    ) -> bool:
        row = await session.get(DespesaTable, despesa_id)
        if row is None or str(row.oficina_id) != str(oficina_id):
            return False
        await session.delete(row)
        await session.commit()
        return True
