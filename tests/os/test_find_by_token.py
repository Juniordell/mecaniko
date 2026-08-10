"""Tests for OSRepository.find_by_token — approval-token expiry (M-2 / L-10).

Uses a real in-memory SQLite DB so the actual expiry comparison runs. SQLite
returns naive datetimes, which is exactly the case that must not raise.
"""

from datetime import datetime, timedelta, timezone
from decimal import Decimal
from uuid import uuid4

import pytest
import pytest_asyncio
from sqlalchemy.ext.asyncio import async_sessionmaker, create_async_engine
from sqlalchemy.pool import StaticPool

from mecaniko.database import Base
from mecaniko.os.db import OSTable
from mecaniko.os.repository import OSRepository

# Import model modules so all tables register on Base.metadata.
import mecaniko.oficinas.db  # noqa: F401
import mecaniko.usuarios.db  # noqa: F401
import mecaniko.clientes.db  # noqa: F401


@pytest_asyncio.fixture
async def sessionmaker_fx():
    engine = create_async_engine(
        "sqlite+aiosqlite:///:memory:",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
    yield async_sessionmaker(engine, expire_on_commit=False)
    await engine.dispose()


async def _make_os(session, *, token, expira_em) -> None:
    now = datetime.now(timezone.utc)
    session.add(
        OSTable(
            id=uuid4(),
            numero=f"OS-{uuid4().hex[:6]}",
            status="aguardando_aprovacao",
            criado_em=now,
            atualizado_em=now,
            oficina_id=uuid4(),
            veiculo_id=uuid4(),
            total=Decimal("100.00"),
            token_aprovacao=token,
            token_expira_em=expira_em,
        )
    )
    await session.commit()


@pytest.mark.fast
async def test_find_by_token_returns_os_when_not_expired(sessionmaker_fx):
    token = uuid4()
    # Naive future datetime (as SQLite stores it) — must not raise.
    future = datetime.now(timezone.utc).replace(tzinfo=None) + timedelta(days=1)
    async with sessionmaker_fx() as s:
        await _make_os(s, token=token, expira_em=future)
    async with sessionmaker_fx() as s:
        row = await OSRepository().find_by_token(s, token)
    assert row is not None
    assert row.token_aprovacao == token


@pytest.mark.fast
async def test_find_by_token_rejects_expired_token(sessionmaker_fx):
    token = uuid4()
    past = datetime.now(timezone.utc).replace(tzinfo=None) - timedelta(days=1)
    async with sessionmaker_fx() as s:
        await _make_os(s, token=token, expira_em=past)
    async with sessionmaker_fx() as s:
        row = await OSRepository().find_by_token(s, token)
    assert row is None  # expired → not resolvable on the public read path


@pytest.mark.fast
async def test_find_by_token_unknown_token_returns_none(sessionmaker_fx):
    async with sessionmaker_fx() as s:
        assert await OSRepository().find_by_token(s, uuid4()) is None
