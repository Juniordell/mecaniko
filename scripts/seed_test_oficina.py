"""
Create a fictional test oficina with clients, vehicles, and OS.

Usage:
    # Against local dev DB (default):
    uv run python scripts/seed_test_oficina.py

    # Against production Railway DB:
    DATABASE_URL=postgresql+asyncpg://... uv run python scripts/seed_test_oficina.py

Prints the email + password you can log in with, plus direct URLs.
"""

import asyncio
import os
import sys
from datetime import datetime, timezone
from decimal import Decimal
from uuid import uuid4

from passlib.context import CryptContext
from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession, create_async_engine
from sqlalchemy.orm import sessionmaker

sys.path.insert(0, "src")

from mecaniko.clientes.db import ClienteTable, VeiculoTable
from mecaniko.database import Base, _normalize_url
from mecaniko.oficinas.db import OficinasTable
from mecaniko.os.db import ItemOSTable, OSTable

_pwd_ctx = CryptContext(schemes=["bcrypt"], deprecated="auto")

EMAIL = "teste@mecaniko.com"
SENHA = "Teste@123"
NOME_OFICINA = "Oficina do Zé (Teste)"

# Use YOUR real phone number here to receive WhatsApp messages in the test
# Format: +5511999999999
TELEFONE_TESTE = "+5511999999999"


async def seed(database_url: str) -> None:
    url = _normalize_url(database_url)
    engine = create_async_engine(url, echo=False)
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)

    Session = sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)

    async with Session() as session:
        # Check if test oficina already exists
        from sqlalchemy import select
        existing = await session.execute(
            select(OficinasTable).where(OficinasTable.email == EMAIL)
        )
        oficina = existing.scalar_one_or_none()

        if oficina is None:
            oficina = OficinasTable(
                id=uuid4(),
                nome=NOME_OFICINA,
                email=EMAIL,
                senha_hash=_pwd_ctx.hash(SENHA),
                api_key=str(uuid4()),
                pix_key="11.999.999/0001-00",
                cnpj="11.999.999/0001-00",
                criado_em=datetime.now(timezone.utc),
            )
            session.add(oficina)
            await session.flush()
            print(f"✓ Oficina criada: {NOME_OFICINA}")
        else:
            print(f"→ Oficina já existe, reutilizando: {NOME_OFICINA}")

        # Client 1 — Carlos Silva (use your own phone for WhatsApp testing)
        cliente1 = ClienteTable(
            id=uuid4(),
            nome="Carlos Silva",
            telefone=TELEFONE_TESTE,
            email="carlos@cliente.com",
            oficina_id=oficina.id,
        )
        session.add(cliente1)

        veiculo1 = VeiculoTable(
            id=uuid4(),
            placa="ABC1234",
            marca="Fiat",
            modelo="Uno",
            ano=2015,
            cor="Branco",
            cliente_id=cliente1.id,
            oficina_id=oficina.id,
        )
        session.add(veiculo1)

        # Client 2 — Maria Oliveira
        cliente2 = ClienteTable(
            id=uuid4(),
            nome="Maria Oliveira",
            telefone="+5511888888888",
            email="maria@cliente.com",
            oficina_id=oficina.id,
        )
        session.add(cliente2)

        veiculo2 = VeiculoTable(
            id=uuid4(),
            placa="XYZ5678",
            marca="Volkswagen",
            modelo="Gol",
            ano=2018,
            cor="Prata",
            cliente_id=cliente2.id,
            oficina_id=oficina.id,
        )
        session.add(veiculo2)

        await session.flush()

        # OS 1 — rascunho (ready to send for approval)
        now = datetime.now(timezone.utc)
        from sqlalchemy import func
        count_result = await session.execute(
            select(func.count()).select_from(OSTable)
        )
        count = count_result.scalar_one()

        os1 = OSTable(
            id=uuid4(),
            numero=f"OS-{count + 1:04d}",
            status="rascunho",
            criado_em=now,
            atualizado_em=now,
            oficina_id=oficina.id,
            veiculo_id=veiculo1.id,
            fotos=[],
            descricao_estruturada="Troca de correia dentada + tensor. Veículo com 80.000 km.",
            tipo_servico="manutencao_preventiva",
            total_mao_obra=Decimal("480.00"),
            total_pecas=Decimal("520.00"),
            total=Decimal("1000.00"),
        )
        session.add(os1)
        await session.flush()

        for item in [
            ("Correia dentada", "peca", Decimal("280.00")),
            ("Tensor correia", "peca", Decimal("140.00")),
            ("Bomba d'água", "peca", Decimal("100.00")),
            ("Mão de obra · 4h", "mao_obra", Decimal("480.00")),
        ]:
            descricao, tipo, valor = item
            session.add(ItemOSTable(
                id=uuid4(),
                os_id=os1.id,
                descricao=descricao,
                tipo=tipo,
                quantidade=Decimal("1"),
                valor_unitario=valor,
                valor_total=valor,
            ))

        # OS 2 — em_andamento
        os2 = OSTable(
            id=uuid4(),
            numero=f"OS-{count + 2:04d}",
            status="em_andamento",
            criado_em=now,
            atualizado_em=now,
            oficina_id=oficina.id,
            veiculo_id=veiculo2.id,
            fotos=[],
            descricao_estruturada="Revisão completa 60.000 km: troca de óleo, filtros e velas.",
            tipo_servico="revisao",
            total_mao_obra=Decimal("320.00"),
            total_pecas=Decimal("380.00"),
            total=Decimal("700.00"),
        )
        session.add(os2)
        await session.flush()

        for item in [
            ("Óleo motor 5W30 · 4L", "peca", Decimal("180.00")),
            ("Filtro de óleo", "peca", Decimal("60.00")),
            ("Filtro de ar", "peca", Decimal("80.00")),
            ("Jogo de velas", "peca", Decimal("60.00")),
            ("Mão de obra revisão", "mao_obra", Decimal("320.00")),
        ]:
            descricao, tipo, valor = item
            session.add(ItemOSTable(
                id=uuid4(),
                os_id=os2.id,
                descricao=descricao,
                tipo=tipo,
                quantidade=Decimal("1"),
                valor_unitario=valor,
                valor_total=valor,
            ))

        await session.commit()

    await engine.dispose()

    print()
    print("=" * 60)
    print("  OFICINA DE TESTE CRIADA")
    print("=" * 60)
    print(f"  Email:  {EMAIL}")
    print(f"  Senha:  {SENHA}")
    print(f"  Telefone WhatsApp teste: {TELEFONE_TESTE}")
    print()
    print("  OS criadas:")
    print(f"    {os1.numero} · rascunho  → Fiat Uno (Carlos)")
    print(f"    {os2.numero} · em_andamento → VW Gol (Maria)")
    print()
    print("  Fluxo de teste sugerido:")
    print("  1. Faça login com as credenciais acima")
    print(f"  2. Abra a {os1.numero} e clique 'Enviar para aprovação'")
    print(f"     → WhatsApp chega em {TELEFONE_TESTE}")
    print("  3. Clique o link no WhatsApp → aprove no celular")
    print("  4. Volte ao app → 'Iniciar OS' → 'Concluir' → 'Pagar'")
    print("  5. Verifique o Dashboard")
    print("=" * 60)


if __name__ == "__main__":
    db_url = os.getenv("DATABASE_URL", "sqlite+aiosqlite:///./dev.db")
    asyncio.run(seed(db_url))
