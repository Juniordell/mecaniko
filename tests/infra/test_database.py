"""Failing tests for src.mecaniko.database.

These tests are RED by design — the module src.mecaniko.database does not
exist yet.  Every test in this file will fail with ImportError until the
implementer creates that module.
"""

import pytest
from mecaniko.database import get_db, get_engine, get_session_factory, init_db
from sqlalchemy.ext.asyncio import AsyncEngine, AsyncSession, async_sessionmaker

IN_MEMORY_URL = "sqlite+aiosqlite:///:memory:"


class TestGetEngine:
    """get_engine(url) must return a configured AsyncEngine."""

    @pytest.mark.asyncio
    async def test_returns_async_engine(self):
        engine = get_engine(IN_MEMORY_URL)
        assert isinstance(engine, AsyncEngine)

    @pytest.mark.asyncio
    async def test_engine_url_matches_input(self):
        engine = get_engine(IN_MEMORY_URL)
        # SQLAlchemy stores the driver-qualified URL; we just check the
        # rendered string contains the key parts.
        rendered = str(engine.url)
        assert "sqlite" in rendered
        assert "memory" in rendered

    @pytest.mark.asyncio
    async def test_different_urls_produce_different_engines(self):
        engine_a = get_engine(IN_MEMORY_URL)
        engine_b = get_engine("sqlite+aiosqlite:///./other.db")
        assert str(engine_a.url) != str(engine_b.url)


class TestGetSessionFactory:
    """get_session_factory(engine) must return an async sessionmaker."""

    @pytest.mark.asyncio
    async def test_returns_async_sessionmaker(self):
        engine = get_engine(IN_MEMORY_URL)
        factory = get_session_factory(engine)
        assert isinstance(factory, async_sessionmaker)

    @pytest.mark.asyncio
    async def test_session_factory_produces_async_session(self):
        engine = get_engine(IN_MEMORY_URL)
        factory = get_session_factory(engine)
        async with factory() as session:
            assert isinstance(session, AsyncSession)


class TestGetDb:
    """get_db() must be an async generator that yields and closes a session."""

    @pytest.mark.asyncio
    async def test_get_db_yields_async_session(self):
        engine = get_engine(IN_MEMORY_URL)
        # get_db is expected to be a dependency-injectable async generator.
        # We drive it manually to verify yield type and teardown.
        gen = get_db(engine)
        session = await gen.__anext__()
        assert isinstance(session, AsyncSession)
        # Drive teardown — must not raise.
        try:
            await gen.__anext__()
        except StopAsyncIteration:
            pass

    @pytest.mark.asyncio
    async def test_get_db_closes_session_after_use(self):
        """Session must not be active (open) once the generator is exhausted."""
        engine = get_engine(IN_MEMORY_URL)
        gen = get_db(engine)
        session = await gen.__anext__()
        # Consume the generator to trigger teardown.
        try:
            await gen.__anext__()
        except StopAsyncIteration:
            pass
        # After teardown the session's underlying connection should be closed.
        assert not session.is_active


class TestInitDb:
    """init_db(engine) must create all tables against the given engine."""

    @pytest.mark.asyncio
    async def test_init_db_does_not_raise_on_in_memory_sqlite(self):
        engine = get_engine(IN_MEMORY_URL)
        # Must complete without raising any exception.
        await init_db(engine)

    @pytest.mark.asyncio
    async def test_init_db_is_idempotent(self):
        """Calling init_db twice on the same engine must not raise."""
        engine = get_engine(IN_MEMORY_URL)
        await init_db(engine)
        await init_db(engine)
