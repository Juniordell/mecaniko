import asyncio
import sys
from pathlib import Path
from logging.config import fileConfig

from alembic import context
from sqlalchemy.ext.asyncio import create_async_engine

# Ensure src/ is on the path so `mecaniko.*` imports resolve
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "src"))

from mecaniko.database import Base

# Import all ORM tables so their metadata is registered on Base
from mecaniko.clientes.db import ClienteTable, VeiculoTable  # noqa: F401
from mecaniko.fornecedores.db import FornecedoresTable, PedidoPecaTable  # noqa: F401
from mecaniko.mecanicos.db import MecanicoTable  # noqa: F401
from mecaniko.oficinas.db import OficinasTable  # noqa: F401
from mecaniko.os.db import ItemOSTable, LembreteRevisaoTable, OSTable  # noqa: F401

import os

config = context.config
if config.config_file_name is not None:
    fileConfig(config.config_file_name)

# Override with DATABASE_URL env var if present (Railway, CI, etc.)
db_url = os.environ.get("DATABASE_URL")
if db_url:
    # SQLAlchemy async drivers — handle both Railway variants
    db_url = db_url.replace("postgresql://", "postgresql+asyncpg://", 1)
    db_url = db_url.replace("postgres://", "postgresql+asyncpg://", 1)
    config.set_main_option("sqlalchemy.url", db_url)

target_metadata = Base.metadata


def run_migrations_offline() -> None:
    url = config.get_main_option("sqlalchemy.url")
    context.configure(
        url=url,
        target_metadata=target_metadata,
        literal_binds=True,
        dialect_opts={"paramstyle": "named"},
    )
    with context.begin_transaction():
        context.run_migrations()


async def run_migrations_online() -> None:
    url = config.get_main_option("sqlalchemy.url")
    connectable = create_async_engine(url)
    async with connectable.connect() as connection:
        await connection.run_sync(
            lambda sync_conn: context.configure(
                connection=sync_conn,
                target_metadata=target_metadata,
            )
        )
        async with connection.begin():
            await connection.run_sync(lambda _: context.run_migrations())
    await connectable.dispose()


def run_migrations():
    if context.is_offline_mode():
        run_migrations_offline()
    else:
        asyncio.run(run_migrations_online())


run_migrations()
