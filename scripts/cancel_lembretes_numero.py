"""Cancel all pending lembretes for a given phone number.

Usage:
    DATABASE_URL=<url> uv run python scripts/cancel_lembretes_numero.py +51994103613
"""
import asyncio
import os
import sys

sys.path.insert(0, "src")

from sqlalchemy import text
from sqlalchemy.ext.asyncio import create_async_engine

from mecaniko.database import _normalize_url


async def main(telefone: str) -> None:
    url = _normalize_url(os.environ.get("DATABASE_URL", "sqlite+aiosqlite:///./dev.db"))
    engine = create_async_engine(url)
    async with engine.begin() as conn:
        # Show what we're about to cancel
        rows = await conn.execute(
            text(
                "SELECT id, os_id, dias, enviar_em, enviado, cancelado "
                "FROM lembretes_revisao WHERE cliente_telefone = :tel"
            ),
            {"tel": telefone},
        )
        records = rows.fetchall()
        if not records:
            print(f"No lembretes found for {telefone}")
            await engine.dispose()
            return

        print(f"Found {len(records)} lembrete(s) for {telefone}:")
        for r in records:
            status = "cancelado" if r.cancelado else ("enviado" if r.enviado else "pendente")
            print(f"  id={r.id}  os={r.os_id}  dias={r.dias}  enviar_em={r.enviar_em}  [{status}]")

        # Cancel all pending ones
        result = await conn.execute(
            text(
                "UPDATE lembretes_revisao SET cancelado = true "
                "WHERE cliente_telefone = :tel AND cancelado = false AND enviado = false"
            ),
            {"tel": telefone},
        )
        print(f"\nCancelled {result.rowcount} pending lembrete(s) for {telefone}.")

    await engine.dispose()


if __name__ == "__main__":
    if len(sys.argv) < 2:
        print("Usage: DATABASE_URL=<url> uv run python scripts/cancel_lembretes_numero.py <phone>")
        sys.exit(1)
    asyncio.run(main(sys.argv[1]))
