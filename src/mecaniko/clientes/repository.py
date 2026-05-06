"""Repository classes for Cliente and Veiculo ORM operations."""

from dataclasses import dataclass
from datetime import datetime
from uuid import UUID, uuid4

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from mecaniko.clientes.db import ClienteTable, VeiculoTable


@dataclass
class ClienteStats:
    cliente: ClienteTable
    total_veiculos: int
    total_os: int
    ultima_visita: datetime | None


@dataclass
class VeiculoStats:
    veiculo: VeiculoTable
    total_os: int
    ultima_visita: datetime | None


class ClienteRepository:
    async def create(
        self,
        session: AsyncSession,
        *,
        nome: str,
        telefone: str,
        email: str | None = None,
        oficina_id: UUID,
    ) -> ClienteTable:
        row = ClienteTable(
            id=uuid4(),
            nome=nome,
            telefone=telefone,
            email=email,
            oficina_id=oficina_id,
        )
        session.add(row)
        await session.commit()
        await session.refresh(row)
        return row

    async def find_by_id(self, session: AsyncSession, id: UUID) -> ClienteTable | None:
        return await session.get(ClienteTable, id)

    async def find_by_telefone_and_oficina(
        self,
        session: AsyncSession,
        telefone: str,
        oficina_id: UUID,
    ) -> ClienteTable | None:
        result = await session.execute(
            select(ClienteTable).where(
                ClienteTable.telefone == telefone,
                ClienteTable.oficina_id == oficina_id,
            )
        )
        return result.scalar_one_or_none()

    async def list_with_stats(
        self, session: AsyncSession, oficina_id: UUID
    ) -> list[ClienteStats]:
        from mecaniko.os.db import OSTable

        clientes_result = await session.execute(
            select(ClienteTable).where(ClienteTable.oficina_id == oficina_id)
        )
        clientes = clientes_result.scalars().all()

        stats: list[ClienteStats] = []
        for cliente in clientes:
            veiculos_result = await session.execute(
                select(VeiculoTable).where(VeiculoTable.cliente_id == cliente.id)
            )
            veiculos = veiculos_result.scalars().all()
            veiculo_ids = [v.id for v in veiculos]

            total_os = 0
            ultima_visita: datetime | None = None

            if veiculo_ids:
                count_result = await session.execute(
                    select(func.count()).select_from(OSTable).where(
                        OSTable.veiculo_id.in_(veiculo_ids)
                    )
                )
                total_os = count_result.scalar_one() or 0

                uv_result = await session.execute(
                    select(func.max(OSTable.criado_em)).where(
                        OSTable.veiculo_id.in_(veiculo_ids),
                        OSTable.status == "concluida",
                    )
                )
                ultima_visita = uv_result.scalar_one()

            stats.append(
                ClienteStats(
                    cliente=cliente,
                    total_veiculos=len(veiculos),
                    total_os=total_os,
                    ultima_visita=ultima_visita,
                )
            )
        return stats

    async def get_with_vehicles(
        self, session: AsyncSession, id: UUID, oficina_id: UUID
    ) -> tuple[ClienteTable, list[VeiculoStats]] | None:
        from mecaniko.os.db import OSTable

        cliente = await session.get(ClienteTable, id)
        if cliente is None or str(cliente.oficina_id) != str(oficina_id):
            return None

        veiculos_result = await session.execute(
            select(VeiculoTable).where(VeiculoTable.cliente_id == cliente.id)
        )
        veiculos = veiculos_result.scalars().all()

        veiculo_stats: list[VeiculoStats] = []
        for veiculo in veiculos:
            count_result = await session.execute(
                select(func.count()).select_from(OSTable).where(
                    OSTable.veiculo_id == veiculo.id
                )
            )
            total_os = count_result.scalar_one() or 0

            uv_result = await session.execute(
                select(func.max(OSTable.criado_em)).where(
                    OSTable.veiculo_id == veiculo.id,
                    OSTable.status == "concluida",
                )
            )
            ultima_visita = uv_result.scalar_one()

            veiculo_stats.append(
                VeiculoStats(veiculo=veiculo, total_os=total_os, ultima_visita=ultima_visita)
            )

        return cliente, veiculo_stats

    async def update(
        self,
        session: AsyncSession,
        id: UUID,
        *,
        nome: str | None = None,
        telefone: str | None = None,
        email: str | None = None,
        email_provided: bool = False,
    ) -> ClienteTable | None:
        cliente = await session.get(ClienteTable, id)
        if cliente is None:
            return None
        if nome is not None:
            cliente.nome = nome
        if telefone is not None:
            cliente.telefone = telefone
        if email_provided:
            cliente.email = email
        await session.commit()
        await session.refresh(cliente)
        return cliente


class VeiculoRepository:
    async def create(
        self,
        session: AsyncSession,
        *,
        placa: str,
        marca: str,
        modelo: str,
        ano: int,
        cor: str | None = None,
        cliente_id: UUID,
        oficina_id: UUID,
    ) -> VeiculoTable:
        placa = placa.upper().replace("-", "").replace(" ", "")
        row = VeiculoTable(
            id=uuid4(),
            placa=placa,
            marca=marca,
            modelo=modelo,
            ano=ano,
            cor=cor,
            cliente_id=cliente_id,
            oficina_id=oficina_id,
        )
        session.add(row)
        await session.commit()
        await session.refresh(row)
        return row

    async def find_by_placa_and_oficina(
        self,
        session: AsyncSession,
        placa: str,
        oficina_id: UUID,
    ) -> VeiculoTable | None:
        placa = placa.upper().replace("-", "").replace(" ", "")
        result = await session.execute(
            select(VeiculoTable).where(
                VeiculoTable.placa == placa,
                VeiculoTable.oficina_id == oficina_id,
            )
        )
        return result.scalar_one_or_none()

    async def find_by_placa_with_history(
        self,
        session: AsyncSession,
        placa: str,
        oficina_id: UUID,
    ) -> tuple["VeiculoTable", "ClienteTable", list] | None:
        from mecaniko.os.db import OSTable

        placa = placa.upper().replace("-", "").replace(" ", "")
        veiculo_result = await session.execute(
            select(VeiculoTable).where(
                VeiculoTable.placa == placa,
                VeiculoTable.oficina_id == oficina_id,
            )
        )
        veiculo = veiculo_result.scalar_one_or_none()
        if veiculo is None:
            return None

        cliente = await session.get(ClienteTable, veiculo.cliente_id)
        if cliente is None:
            return None

        os_result = await session.execute(
            select(OSTable)
            .where(OSTable.veiculo_id == veiculo.id)
            .order_by(OSTable.criado_em.desc())
        )
        os_list = list(os_result.scalars().all())

        return veiculo, cliente, os_list

    async def create_for_oficina(
        self,
        session: AsyncSession,
        *,
        placa: str,
        marca: str,
        modelo: str,
        ano: int,
        cor: str | None,
        cliente_id: UUID,
        oficina_id: UUID,
    ) -> VeiculoTable:
        placa = placa.upper().replace("-", "").replace(" ", "")
        existing = await session.execute(
            select(VeiculoTable).where(
                VeiculoTable.placa == placa,
                VeiculoTable.oficina_id == oficina_id,
            )
        )
        if existing.scalar_one_or_none() is not None:
            raise ValueError("Placa já cadastrada nesta oficina")

        row = VeiculoTable(
            id=uuid4(),
            placa=placa,
            marca=marca,
            modelo=modelo,
            ano=ano,
            cor=cor,
            cliente_id=cliente_id,
            oficina_id=oficina_id,
        )
        session.add(row)
        await session.commit()
        await session.refresh(row)
        return row
