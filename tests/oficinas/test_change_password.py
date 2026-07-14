"""Regression tests for POST /api/auth/me/password (H-3).

The bug: change_password verified and wrote the new hash on the OFICINAS
row, but login() authenticates against usuarios.senha_hash first. So for any
backfilled account the new password silently never applied — the old one
kept working. These tests pin the credential to the usuarios row.
"""

from unittest.mock import AsyncMock, MagicMock, patch
from uuid import UUID, uuid4

import pytest
from httpx import ASGITransport, AsyncClient
from mecaniko.api.main import app
from mecaniko.auth import CurrentUser, get_current_user
from mecaniko.os.routes import get_session
from passlib.context import CryptContext

_pwd = CryptContext(schemes=["bcrypt"], deprecated="auto")

_USER_ID = UUID("00000000-0000-0000-0000-0000000000a1")
_OFICINA_ID = UUID("00000000-0000-0000-0000-0000000000b2")
_CURRENT = "senha-atual-123"
_NEW = "senha-nova-4567"


def _current_user() -> CurrentUser:
    return CurrentUser(
        user_id=_USER_ID,
        oficina_id=_OFICINA_ID,
        nome="Tork",
        email="tork@mecaniko.com.br",
        role="admin",
    )


@pytest.fixture
async def client():
    app.dependency_overrides[get_session] = lambda: AsyncMock()
    app.dependency_overrides[get_current_user] = _current_user
    async with AsyncClient(
        transport=ASGITransport(app=app), base_url="http://test"
    ) as c:
        yield c
    app.dependency_overrides.clear()


@pytest.mark.fast
async def test_change_password_writes_usuarios_row_not_oficina(client):
    """The new hash must be written via UsuariosRepository.update (the row
    login checks), and OficinasRepository.update must NOT be touched."""
    user_row = MagicMock()
    user_row.id = _USER_ID
    user_row.oficina_id = _OFICINA_ID
    user_row.senha_hash = _pwd.hash(_CURRENT)

    users_repo = AsyncMock()
    users_repo.find_by_id_global.return_value = user_row
    oficinas_repo = AsyncMock()

    with (
        patch("mecaniko.oficinas.routes.UsuariosRepository", return_value=users_repo),
        patch("mecaniko.oficinas.routes.OficinasRepository", return_value=oficinas_repo),
    ):
        resp = await client.post(
            "/api/auth/me/password",
            json={"senha_atual": _CURRENT, "nova_senha": _NEW},
            headers={"Authorization": "Bearer x"},
        )

    assert resp.status_code == 204
    users_repo.update.assert_awaited_once()
    # The update must carry the new hash and target the usuarios row.
    args, kwargs = users_repo.update.call_args
    assert _USER_ID in args
    assert _pwd.verify(_NEW, kwargs["senha_hash"])
    # The legacy oficinas path must not run when a usuarios row exists.
    oficinas_repo.update.assert_not_called()


@pytest.mark.fast
async def test_change_password_wrong_current_rejected(client):
    """Wrong current password → 400 and no write."""
    user_row = MagicMock()
    user_row.id = _USER_ID
    user_row.oficina_id = _OFICINA_ID
    user_row.senha_hash = _pwd.hash(_CURRENT)

    users_repo = AsyncMock()
    users_repo.find_by_id_global.return_value = user_row

    with (
        patch("mecaniko.oficinas.routes.UsuariosRepository", return_value=users_repo),
        patch("mecaniko.oficinas.routes.OficinasRepository", return_value=AsyncMock()),
    ):
        resp = await client.post(
            "/api/auth/me/password",
            json={"senha_atual": "errada-errada", "nova_senha": _NEW},
            headers={"Authorization": "Bearer x"},
        )

    assert resp.status_code == 400
    users_repo.update.assert_not_called()
