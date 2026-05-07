"""Repository for PecaEstoque ORM operations."""

from datetime import datetime, timezone
from decimal import Decimal
from uuid import UUID, uuid4

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from mecaniko.estoque.db import PecaEstoqueTable


class EstoqueRepository:
    async def create(
        self,
        session: AsyncSession,
        *,
        oficina_id: UUID,
        descricao: str,
        sku: str | None = None,
        marca: str | None = None,
        categoria: str | None = None,
        quantidade: int = 0,
        quantidade_minima: int = 0,
        valor_compra: Decimal | None = None,
        valor_venda: Decimal | None = None,
        fornecedor_id: UUID | None = None,
    ) -> PecaEstoqueTable:
        now = datetime.now(timezone.utc)
        row = PecaEstoqueTable(
            id=uuid4(),
            oficina_id=oficina_id,
            descricao=descricao,
            sku=sku,
            marca=marca,
            categoria=categoria,
            quantidade=quantidade,
            quantidade_minima=quantidade_minima,
            valor_compra=valor_compra,
            valor_venda=valor_venda,
            fornecedor_id=fornecedor_id,
            ativo=True,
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
        apenas_ativos: bool = True,
        apenas_baixo: bool = False,
        categoria: str | None = None,
    ) -> list[PecaEstoqueTable]:
        stmt = (
            select(PecaEstoqueTable)
            .where(PecaEstoqueTable.oficina_id == oficina_id)
            .order_by(PecaEstoqueTable.descricao.asc())
        )
        if apenas_ativos:
            stmt = stmt.where(PecaEstoqueTable.ativo.is_(True))
        if apenas_baixo:
            stmt = stmt.where(
                PecaEstoqueTable.quantidade <= PecaEstoqueTable.quantidade_minima,
                PecaEstoqueTable.quantidade_minima > 0,
            )
        if categoria is not None:
            stmt = stmt.where(PecaEstoqueTable.categoria == categoria)
        result = await session.execute(stmt)
        return list(result.scalars().all())

    async def find_by_id(
        self, session: AsyncSession, peca_id: UUID, oficina_id: UUID
    ) -> PecaEstoqueTable | None:
        row = await session.get(PecaEstoqueTable, peca_id)
        if row is None or str(row.oficina_id) != str(oficina_id):
            return None
        return row

    async def update(
        self, session: AsyncSession, peca_id: UUID, **fields
    ) -> PecaEstoqueTable | None:
        row = await session.get(PecaEstoqueTable, peca_id)
        if row is None:
            return None
        for key, value in fields.items():
            setattr(row, key, value)
        row.atualizado_em = datetime.now(timezone.utc)
        await session.commit()
        await session.refresh(row)
        return row

    async def adjust_quantidade(
        self, session: AsyncSession, peca_id: UUID, delta: int
    ) -> PecaEstoqueTable | None:
        row = await session.get(PecaEstoqueTable, peca_id)
        if row is None:
            return None
        row.quantidade = max(0, row.quantidade + delta)
        row.atualizado_em = datetime.now(timezone.utc)
        await session.commit()
        await session.refresh(row)
        return row

    async def delete(
        self, session: AsyncSession, peca_id: UUID, oficina_id: UUID
    ) -> bool:
        row = await session.get(PecaEstoqueTable, peca_id)
        if row is None or str(row.oficina_id) != str(oficina_id):
            return False
        await session.delete(row)
        await session.commit()
        return True
