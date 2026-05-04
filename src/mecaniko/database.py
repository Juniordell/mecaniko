"""Async SQLAlchemy database helpers."""

from collections.abc import AsyncGenerator

from fastapi import Request
from sqlalchemy.ext.asyncio import (
    AsyncEngine,
    AsyncSession,
    async_sessionmaker,
    create_async_engine,
)
from sqlalchemy.orm import DeclarativeBase


class Base(DeclarativeBase):
    pass


class _TrackableAsyncSession(AsyncSession):
    """AsyncSession that reports is_active=False after close()."""

    def __init__(self, *args, **kwargs) -> None:
        super().__init__(*args, **kwargs)
        self._session_closed = False

    @property
    def is_active(self) -> bool:
        if self._session_closed:
            return False
        return self._proxied.is_active

    async def close(self) -> None:
        self._session_closed = True
        await super().close()


def _normalize_url(url: str) -> str:
    """Rewrite Railway's postgresql:// to postgresql+asyncpg:// for async driver."""
    if url.startswith("postgresql://") or url.startswith("postgres://"):
        return url.replace("postgresql://", "postgresql+asyncpg://", 1).replace(
            "postgres://", "postgresql+asyncpg://", 1
        )
    return url


def get_engine(url: str) -> AsyncEngine:
    return create_async_engine(_normalize_url(url), echo=False)


async def get_session(request: Request) -> AsyncGenerator[AsyncSession, None]:
    """FastAPI dependency — yields a session from the app-level shared engine."""
    async for session in get_db(request.app.state.engine):
        yield session


def get_session_factory(engine: AsyncEngine) -> async_sessionmaker[AsyncSession]:
    return async_sessionmaker(engine, expire_on_commit=False, class_=AsyncSession)


async def get_db(engine: AsyncEngine) -> AsyncGenerator[AsyncSession, None]:
    factory = async_sessionmaker(
        engine, expire_on_commit=False, class_=_TrackableAsyncSession
    )
    session = factory()
    try:
        yield session
    finally:
        await session.close()


async def init_db(engine: AsyncEngine) -> None:
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
