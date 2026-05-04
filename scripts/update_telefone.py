"""Update Carlos Silva's phone number in the test oficina."""
import asyncio
import os
import sys

sys.path.insert(0, "src")

from sqlalchemy import text
from sqlalchemy.ext.asyncio import create_async_engine

from mecaniko.database import _normalize_url

NOVO_TELEFONE = "+5551996110728"


async def main() -> None:
    url = _normalize_url(os.environ.get("DATABASE_URL", "sqlite+aiosqlite:///./dev.db"))
    engine = create_async_engine(url)
    async with engine.begin() as conn:
        result = await conn.execute(
            text("UPDATE clientes SET telefone = :tel WHERE nome = 'Carlos Silva'"),
            {"tel": NOVO_TELEFONE},
        )
        print(f"Rows updated: {result.rowcount}")
    await engine.dispose()


if __name__ == "__main__":
    asyncio.run(main())
