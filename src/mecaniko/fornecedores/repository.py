"""CRUD repository for fornecedores."""

from datetime import datetime, timezone
from uuid import UUID, uuid4

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from mecaniko.fornecedores.db import FornecedoresTable


class FornecedoresRepository:
    async def create(
        self,
        session: AsyncSession,
        *,
        oficina_id: UUID,
        nome: str,
        whatsapp: str | None,
        especialidade: str | None,
    ) -> FornecedoresTable:
        row = FornecedoresTable(
            id=uuid4(),
            oficina_id=oficina_id,
            nome=nome,
            whatsapp=whatsapp,
            especialidade=especialidade,
            ativo=True,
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
        only_active: bool = False,
    ) -> list[FornecedoresTable]:
        stmt = select(FornecedoresTable).where(FornecedoresTable.oficina_id == oficina_id)
        if only_active:
            stmt = stmt.where(FornecedoresTable.ativo.is_(True))
        stmt = stmt.order_by(FornecedoresTable.nome)
        result = await session.execute(stmt)
        return list(result.scalars().all())

    async def find_by_id(self, session: AsyncSession, id: UUID) -> FornecedoresTable | None:
        return await session.get(FornecedoresTable, id)

    async def find_by_nome(
        self,
        session: AsyncSession,
        oficina_id: UUID,
        nome: str,
    ) -> FornecedoresTable | None:
        stmt = select(FornecedoresTable).where(
            FornecedoresTable.oficina_id == oficina_id,
            FornecedoresTable.nome.ilike(nome),
        )
        result = await session.execute(stmt)
        return result.scalar_one_or_none()

    async def update(self, session: AsyncSession, id: UUID, **fields) -> FornecedoresTable | None:
        row = await session.get(FornecedoresTable, id)
        if row is None:
            return None
        for k, v in fields.items():
            if v is not None:
                setattr(row, k, v)
        await session.commit()
        await session.refresh(row)
        return row
