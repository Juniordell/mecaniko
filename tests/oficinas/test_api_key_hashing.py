"""Integration tests for M-3 — API keys hashed at rest + rotation on login.

Uses a real in-memory SQLite DB (shared connection via StaticPool) so the
full path is exercised: signup stores a digest and returns the plaintext,
the plaintext Bearer token authenticates, and login rotates the key so the
previous one stops working.
"""

import hashlib

import pytest
import pytest_asyncio
from httpx import ASGITransport, AsyncClient
from sqlalchemy import text
from sqlalchemy.ext.asyncio import async_sessionmaker, create_async_engine
from sqlalchemy.pool import StaticPool

from mecaniko.api.main import app
from mecaniko.auth import hash_api_key
from mecaniko.database import Base, get_session
from mecaniko.rate_limit import limiter

# Import model modules so their tables register on Base.metadata.
import mecaniko.oficinas.db  # noqa: E402,F401
import mecaniko.usuarios.db  # noqa: E402,F401
import mecaniko.usuarios.membership_db  # noqa: E402,F401
import mecaniko.clientes.db  # noqa: E402,F401
import mecaniko.os.db  # noqa: E402,F401
import mecaniko.despesas.db  # noqa: E402,F401
import mecaniko.mecanicos.db  # noqa: E402,F401
import mecaniko.agenda.db  # noqa: E402,F401
import mecaniko.estoque.db  # noqa: E402,F401
import mecaniko.audit.db  # noqa: E402,F401


@pytest_asyncio.fixture
async def db_client():
    engine = create_async_engine(
        "sqlite+aiosqlite:///:memory:",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
    sessionmaker = async_sessionmaker(engine, expire_on_commit=False)

    async def _override_get_session():
        async with sessionmaker() as s:
            yield s

    # Save/restore the shared app's overrides so this fixture doesn't leak
    # state into other test modules (the app is a module-level singleton).
    saved_overrides = dict(app.dependency_overrides)
    app.dependency_overrides[get_session] = _override_get_session
    # The slowapi limiter is a session-wide in-memory singleton keyed by IP;
    # these tests hit /signup + /login several times. Disable it here so we
    # don't consume the shared rate-limit budget and 429 later signup tests.
    limiter_enabled = limiter.enabled
    limiter.enabled = False
    try:
        async with AsyncClient(
            transport=ASGITransport(app=app), base_url="http://test"
        ) as c:
            yield c, sessionmaker
    finally:
        limiter.enabled = limiter_enabled
        app.dependency_overrides.clear()
        app.dependency_overrides.update(saved_overrides)
        await engine.dispose()


def _hex64(v: str) -> bool:
    return len(v) == 64 and all(ch in "0123456789abcdef" for ch in v)


@pytest.mark.fast
async def test_hash_api_key_is_deterministic_sha256():
    assert hash_api_key("abc") == hashlib.sha256(b"abc").hexdigest()
    assert _hex64(hash_api_key("anything"))


@pytest.mark.fast
async def test_signup_stores_digest_and_returns_plaintext(db_client):
    client, sessionmaker = db_client
    resp = await client.post(
        "/api/auth/signup",
        json={"nome": "Tork Auto", "email": "tork@x.com", "senha": "senhaforte1"},
    )
    assert resp.status_code == 201, resp.text
    plaintext = resp.json()["api_key"]
    # Returned key is the plaintext (a uuid4, 36 chars), not a digest.
    assert len(plaintext) == 36

    async with sessionmaker() as s:
        stored = (
            await s.execute(text("SELECT api_key FROM usuarios"))
        ).scalar_one()
    assert stored != plaintext
    assert stored == hash_api_key(plaintext)
    assert _hex64(stored)


@pytest.mark.fast
async def test_plaintext_key_authenticates(db_client):
    client, _ = db_client
    key = (
        await client.post(
            "/api/auth/signup",
            json={"nome": "Tork Auto", "email": "tork@x.com", "senha": "senhaforte1"},
        )
    ).json()["api_key"]

    ok = await client.get("/api/auth/me", headers={"Authorization": f"Bearer {key}"})
    assert ok.status_code == 200, ok.text
    # The stored digest must NOT authenticate as a Bearer token.
    bad = await client.get(
        "/api/auth/me", headers={"Authorization": f"Bearer {hash_api_key(key)}"}
    )
    assert bad.status_code == 401


@pytest.mark.fast
async def test_login_rotates_key_and_invalidates_old(db_client):
    client, _ = db_client
    first = (
        await client.post(
            "/api/auth/signup",
            json={"nome": "Tork Auto", "email": "tork@x.com", "senha": "senhaforte1"},
        )
    ).json()["api_key"]

    login = await client.post(
        "/api/auth/login", json={"email": "tork@x.com", "senha": "senhaforte1"}
    )
    assert login.status_code == 200, login.text
    rotated = login.json()["api_key"]
    assert rotated != first  # rotation issued a fresh key

    # New key works; the pre-login key no longer authenticates.
    assert (
        await client.get("/api/auth/me", headers={"Authorization": f"Bearer {rotated}"})
    ).status_code == 200
    assert (
        await client.get("/api/auth/me", headers={"Authorization": f"Bearer {first}"})
    ).status_code == 401
