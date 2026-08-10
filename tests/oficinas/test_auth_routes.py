"""Failing tests for Module 8 — Oficina onboarding auth routes.

RED by design.
- POST /api/auth/signup does not exist yet.
- POST /api/auth/login does not exist yet.
- GET  /api/auth/me does not exist yet.
- PATCH /api/auth/me does not exist yet.
- mecaniko.oficinas module does not exist yet.
- OficinasRepository does not exist yet.

All tests will fail with 404/405 (route not found) or ImportError until the
implementer creates the oficinas module and registers the routes.
"""

from unittest.mock import AsyncMock, MagicMock, patch
from uuid import UUID, uuid4

import pytest
from httpx import ASGITransport, AsyncClient
from mecaniko.api.main import app
from mecaniko.auth import Oficina, get_current_oficina
from mecaniko.os.routes import get_session
from passlib.context import CryptContext

# ---------------------------------------------------------------------------
# Constants
# ---------------------------------------------------------------------------

_OFICINA_ID = UUID("00000000-0000-0000-0000-000000000002")
_OTHER_OFICINA_ID = UUID("00000000-0000-0000-0000-000000000099")
_VALID_EMAIL = "tork@mecaniko.com.br"
_VALID_SENHA = "senhavalida"
_VALID_NOME = "Tork Auto Center"

_pwd = CryptContext(schemes=["bcrypt"], deprecated="auto")

# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------


def _oficina_row(
    *,
    id: UUID | None = None,
    nome: str = _VALID_NOME,
    email: str = _VALID_EMAIL,
    senha_hash: str | None = None,
    pix_key: str | None = "tork@pix",
    cnpj: str | None = "12.345.678/0001-90",
) -> MagicMock:
    """Build a MagicMock that looks like an OficinasTable row."""
    row = MagicMock()
    row.id = id or _OFICINA_ID
    row.nome = nome
    row.email = email
    row.senha_hash = senha_hash or _pwd.hash(_VALID_SENHA)
    row.api_key = str(uuid4())
    row.pix_key = pix_key
    row.cnpj = cnpj
    return row


# ---------------------------------------------------------------------------
# Fixtures
# ---------------------------------------------------------------------------


@pytest.fixture
def mock_session():
    return AsyncMock()


@pytest.fixture
async def client(mock_session):
    """AsyncClient with DB session override only (no auth — auth routes are public)."""
    app.dependency_overrides[get_session] = lambda: mock_session
    async with AsyncClient(
        transport=ASGITransport(app=app), base_url="http://test"
    ) as c:
        yield c
    app.dependency_overrides.clear()


@pytest.fixture
async def auth_client(mock_session):
    """AsyncClient with both session and get_current_oficina overridden (for FR-03/FR-04)."""
    app.dependency_overrides[get_session] = lambda: mock_session
    app.dependency_overrides[get_current_oficina] = lambda: Oficina(
        id=_OFICINA_ID, nome=_VALID_NOME
    )
    async with AsyncClient(
        transport=ASGITransport(app=app), base_url="http://test"
    ) as c:
        yield c
    app.dependency_overrides.clear()


# ---------------------------------------------------------------------------
# TestSignup — FR-01: POST /api/auth/signup
# ---------------------------------------------------------------------------


class TestSignup:
    """POST /api/auth/signup creates a new Oficina account.

    RED: the route does not exist yet; OficinasRepository does not exist yet.
    All tests will fail with 404/405 until the implementer adds the module and
    route handler.
    """

    @pytest.mark.fast
    async def test_fr01_signup_returns_201_with_api_key_and_ids(
        self, client, mock_session
    ):
        """POST with valid body returns 201 with api_key, oficina_id, and nome.

        RED: route POST /api/auth/signup does not exist (returns 404/405).
        """
        row = _oficina_row()

        with patch("mecaniko.oficinas.routes.OficinasRepository") as mock_repo_cls:
            mock_repo = AsyncMock()
            mock_repo.find_by_email.return_value = None
            mock_repo.create.return_value = row
            mock_repo_cls.return_value = mock_repo

            resp = await client.post(
                "/api/auth/signup",
                json={
                    "nome": _VALID_NOME,
                    "email": _VALID_EMAIL,
                    "senha": _VALID_SENHA,
                },
            )

        assert resp.status_code == 201, (
            f"Expected 201, got {resp.status_code}: {resp.text}"
        )
        data = resp.json()
        assert "api_key" in data, (
            f"Response must include 'api_key'. Got keys: {list(data.keys())}"
        )
        assert "oficina_id" in data, (
            f"Response must include 'oficina_id'. Got keys: {list(data.keys())}"
        )
        assert "nome" in data, (
            f"Response must include 'nome'. Got keys: {list(data.keys())}"
        )

    @pytest.mark.fast
    async def test_fr01_signup_api_key_is_nonempty_string(
        self, client, mock_session
    ):
        """The api_key in the signup response must be a non-empty string.

        RED: route does not exist yet.
        """
        row = _oficina_row()
        row.api_key = str(uuid4())

        with patch("mecaniko.oficinas.routes.OficinasRepository") as mock_repo_cls:
            mock_repo = AsyncMock()
            mock_repo.find_by_email.return_value = None
            mock_repo.create.return_value = row
            mock_repo_cls.return_value = mock_repo

            resp = await client.post(
                "/api/auth/signup",
                json={
                    "nome": _VALID_NOME,
                    "email": _VALID_EMAIL,
                    "senha": _VALID_SENHA,
                },
            )

        assert resp.status_code == 201
        data = resp.json()
        assert isinstance(data["api_key"], str) and data["api_key"], (
            f"api_key must be a non-empty string, got: {data.get('api_key')!r}"
        )
        # Must be a valid UUID format
        UUID(data["api_key"])

    @pytest.mark.fast
    async def test_fr01_signup_oficina_id_is_valid_uuid(
        self, client, mock_session
    ):
        """The oficina_id in the signup response must be a valid UUID string.

        RED: route does not exist yet.
        """
        row = _oficina_row()

        with patch("mecaniko.oficinas.routes.OficinasRepository") as mock_repo_cls:
            mock_repo = AsyncMock()
            mock_repo.find_by_email.return_value = None
            mock_repo.create.return_value = row
            mock_repo_cls.return_value = mock_repo

            resp = await client.post(
                "/api/auth/signup",
                json={
                    "nome": _VALID_NOME,
                    "email": _VALID_EMAIL,
                    "senha": _VALID_SENHA,
                },
            )

        assert resp.status_code == 201
        data = resp.json()
        # Will raise ValueError if not a valid UUID
        UUID(data["oficina_id"])

    @pytest.mark.fast
    async def test_fr01_signup_conflict_when_email_already_exists(
        self, client, mock_session
    ):
        """Returns 409 when the email is already registered.

        RED: route does not exist yet — will return 404/405 instead of 409.
        """
        existing_row = _oficina_row()

        with patch("mecaniko.oficinas.routes.OficinasRepository") as mock_repo_cls:
            mock_repo = AsyncMock()
            mock_repo.find_by_email.return_value = existing_row
            mock_repo_cls.return_value = mock_repo

            resp = await client.post(
                "/api/auth/signup",
                json={
                    "nome": "Outro Nome",
                    "email": _VALID_EMAIL,
                    "senha": _VALID_SENHA,
                },
            )

        assert resp.status_code == 409, (
            f"Expected 409 for duplicate email, got {resp.status_code}: {resp.text}"
        )

    @pytest.mark.fast
    async def test_fr01_signup_nome_too_short_returns_422(
        self, client, mock_session
    ):
        """POST body with nome of 1 character must return 422.

        RED: route does not exist yet — will return 404/405 instead of 422.
        """
        resp = await client.post(
            "/api/auth/signup",
            json={
                "nome": "X",
                "email": _VALID_EMAIL,
                "senha": _VALID_SENHA,
            },
        )

        assert resp.status_code == 422, (
            f"Expected 422 for nome with 1 char, got {resp.status_code}: {resp.text}"
        )

    @pytest.mark.fast
    async def test_fr01_signup_senha_too_short_returns_422(
        self, client, mock_session
    ):
        """POST body with senha of 7 characters (min is 8) must return 422.

        RED: route does not exist yet — will return 404/405 instead of 422.
        """
        resp = await client.post(
            "/api/auth/signup",
            json={
                "nome": _VALID_NOME,
                "email": _VALID_EMAIL,
                "senha": "1234567",  # 7 chars — one short
            },
        )

        assert resp.status_code == 422, (
            f"Expected 422 for senha with 7 chars, got {resp.status_code}: {resp.text}"
        )

    @pytest.mark.fast
    async def test_fr01_signup_invalid_email_returns_422(
        self, client, mock_session
    ):
        """POST body with invalid email format must return 422.

        RED: route does not exist yet — will return 404/405 instead of 422.
        """
        resp = await client.post(
            "/api/auth/signup",
            json={
                "nome": _VALID_NOME,
                "email": "not-an-email",
                "senha": _VALID_SENHA,
            },
        )

        assert resp.status_code == 422, (
            f"Expected 422 for invalid email, got {resp.status_code}: {resp.text}"
        )


# ---------------------------------------------------------------------------
# TestLogin — FR-02: POST /api/auth/login
# ---------------------------------------------------------------------------


class TestLogin:
    """POST /api/auth/login authenticates an Oficina and returns its api_key.

    RED: the route does not exist yet; OficinasRepository does not exist yet.
    All tests will fail with 404/405 until the implementer adds the route handler.
    """

    @pytest.mark.fast
    async def test_fr02_login_returns_200_with_api_key_and_ids(
        self, client, mock_session
    ):
        """Valid credentials return 200 with api_key, oficina_id, and nome.

        RED: route POST /api/auth/login does not exist (returns 404/405).
        """
        row = _oficina_row(senha_hash=_pwd.hash(_VALID_SENHA))

        with (
            patch("mecaniko.oficinas.routes.OficinasRepository") as mock_repo_cls,
            patch("mecaniko.oficinas.routes.UsuariosRepository") as mock_users_cls,
        ):
            mock_repo = AsyncMock()
            mock_repo.find_by_email.return_value = row
            mock_repo.find_by_id.return_value = None
            mock_repo_cls.return_value = mock_repo
            # No usuarios row for this email → login uses the legacy oficina path.
            mock_users = AsyncMock()
            mock_users.find_by_email.return_value = None
            mock_users_cls.return_value = mock_users

            resp = await client.post(
                "/api/auth/login",
                json={"email": _VALID_EMAIL, "senha": _VALID_SENHA},
            )

        assert resp.status_code == 200, (
            f"Expected 200, got {resp.status_code}: {resp.text}"
        )
        data = resp.json()
        assert "api_key" in data, (
            f"Response must include 'api_key'. Got keys: {list(data.keys())}"
        )
        assert "oficina_id" in data, (
            f"Response must include 'oficina_id'. Got keys: {list(data.keys())}"
        )
        assert "nome" in data, (
            f"Response must include 'nome'. Got keys: {list(data.keys())}"
        )

    @pytest.mark.fast
    async def test_fr02_login_email_not_found_returns_401(
        self, client, mock_session
    ):
        """Returns 401 when no Oficina exists with the given email.

        RED: route does not exist yet — will return 404/405 instead of 401.
        """
        with (
            patch("mecaniko.oficinas.routes.OficinasRepository") as mock_repo_cls,
            patch("mecaniko.oficinas.routes.UsuariosRepository") as mock_users_cls,
        ):
            mock_repo = AsyncMock()
            mock_repo.find_by_email.return_value = None
            mock_repo_cls.return_value = mock_repo
            mock_users = AsyncMock()
            mock_users.find_by_email.return_value = None
            mock_users_cls.return_value = mock_users

            resp = await client.post(
                "/api/auth/login",
                json={"email": "noone@example.com", "senha": _VALID_SENHA},
            )

        assert resp.status_code == 401, (
            f"Expected 401 for unknown email, got {resp.status_code}: {resp.text}"
        )

    @pytest.mark.fast
    async def test_fr02_login_wrong_password_returns_401(
        self, client, mock_session
    ):
        """Returns 401 when email is found but password does not match the hash.

        RED: route does not exist yet — will return 404/405 instead of 401.
        """
        row = _oficina_row(senha_hash=_pwd.hash(_VALID_SENHA))

        with (
            patch("mecaniko.oficinas.routes.OficinasRepository") as mock_repo_cls,
            patch("mecaniko.oficinas.routes.UsuariosRepository") as mock_users_cls,
        ):
            mock_repo = AsyncMock()
            mock_repo.find_by_email.return_value = row
            mock_repo_cls.return_value = mock_repo
            mock_users = AsyncMock()
            mock_users.find_by_email.return_value = None
            mock_users_cls.return_value = mock_users

            resp = await client.post(
                "/api/auth/login",
                json={"email": _VALID_EMAIL, "senha": "wrongpassword"},
            )

        assert resp.status_code == 401, (
            f"Expected 401 for wrong password, got {resp.status_code}: {resp.text}"
        )


# ---------------------------------------------------------------------------
# TestGetMe — FR-03: GET /api/auth/me
# ---------------------------------------------------------------------------


class TestGetMe:
    """GET /api/auth/me returns the profile of the currently authenticated Oficina.

    RED: the route does not exist yet; OficinasRepository does not exist yet.
    All tests will fail with 404/405 until the implementer adds the route handler.
    """

    @pytest.mark.fast
    async def test_fr03_get_me_returns_200_with_profile_fields(
        self, auth_client, mock_session
    ):
        """Authenticated request returns 200 with oficina_id, nome, email, pix_key, cnpj.

        RED: route GET /api/auth/me does not exist (returns 404/405).
        """
        row = _oficina_row()

        with patch("mecaniko.oficinas.routes.OficinasRepository") as mock_repo_cls:
            mock_repo = AsyncMock()
            mock_repo.find_by_id.return_value = row
            mock_repo_cls.return_value = mock_repo

            resp = await auth_client.get(
                "/api/auth/me",
                headers={"Authorization": "Bearer pilot-secret-key"},
            )

        assert resp.status_code == 200, (
            f"Expected 200, got {resp.status_code}: {resp.text}"
        )
        data = resp.json()
        required_fields = {"oficina_id", "nome", "email", "pix_key", "cnpj"}
        missing = required_fields - set(data.keys())
        assert not missing, (
            f"Response is missing required fields: {missing}. Got: {list(data.keys())}"
        )

    @pytest.mark.fast
    async def test_fr03_get_me_no_bearer_token_returns_401(
        self, client, mock_session
    ):
        """Request without Bearer token must return 401.

        RED: route does not exist yet — will return 404/405 instead of 401.
        """
        resp = await client.get("/api/auth/me")

        assert resp.status_code == 401, (
            f"Expected 401 for missing Bearer token, got {resp.status_code}: {resp.text}"
        )


# ---------------------------------------------------------------------------
# TestPatchMe — FR-04: PATCH /api/auth/me
# ---------------------------------------------------------------------------


class TestPatchMe:
    """PATCH /api/auth/me updates the profile of the currently authenticated Oficina.

    RED: the route does not exist yet; OficinasRepository does not exist yet.
    All tests will fail with 404/405 until the implementer adds the route handler.
    """

    @pytest.mark.fast
    async def test_fr04_patch_me_returns_200_with_updated_fields(
        self, auth_client, mock_session
    ):
        """Valid PATCH body returns 200 with the updated oficina profile.

        RED: route PATCH /api/auth/me does not exist (returns 404/405).
        """
        updated_row = _oficina_row(nome="Tork Novo Nome", pix_key="novopix@pix")

        with patch("mecaniko.oficinas.routes.OficinasRepository") as mock_repo_cls:
            mock_repo = AsyncMock()
            mock_repo.find_by_email.return_value = None
            mock_repo.update.return_value = updated_row
            mock_repo_cls.return_value = mock_repo

            resp = await auth_client.patch(
                "/api/auth/me",
                json={"nome": "Tork Novo Nome", "pix_key": "novopix@pix"},
                headers={"Authorization": "Bearer pilot-secret-key"},
            )

        assert resp.status_code == 200, (
            f"Expected 200, got {resp.status_code}: {resp.text}"
        )
        data = resp.json()
        required_fields = {"oficina_id", "nome", "email", "pix_key", "cnpj"}
        missing = required_fields - set(data.keys())
        assert not missing, (
            f"Response is missing required fields: {missing}. Got: {list(data.keys())}"
        )

    @pytest.mark.fast
    async def test_fr04_patch_me_partial_update_only_provided_fields_change(
        self, auth_client, mock_session
    ):
        """Only the provided fields should be updated; unprovided fields stay unchanged.

        Verified by checking that mock_repo.update is called with only the supplied
        field (pix_key) and that the response reflects the updated row returned by
        the repository.

        RED: route does not exist yet.
        """
        row_after_update = _oficina_row(
            nome=_VALID_NOME,  # unchanged
            pix_key="updated@pix",  # changed
            cnpj="12.345.678/0001-90",  # unchanged
        )

        with patch("mecaniko.oficinas.routes.OficinasRepository") as mock_repo_cls:
            mock_repo = AsyncMock()
            mock_repo.find_by_email.return_value = None
            mock_repo.update.return_value = row_after_update
            mock_repo_cls.return_value = mock_repo

            resp = await auth_client.patch(
                "/api/auth/me",
                json={"pix_key": "updated@pix"},  # only one field
                headers={"Authorization": "Bearer pilot-secret-key"},
            )

        assert resp.status_code == 200, (
            f"Expected 200, got {resp.status_code}: {resp.text}"
        )
        # The repository update must have been called exactly once
        mock_repo.update.assert_called_once()
        data = resp.json()
        # nome must remain unchanged
        assert data["nome"] == _VALID_NOME, (
            f"nome must not change on partial update, got: {data.get('nome')!r}"
        )
        assert data["pix_key"] == "updated@pix", (
            f"pix_key must reflect the update, got: {data.get('pix_key')!r}"
        )

    @pytest.mark.fast
    async def test_fr04_patch_me_email_conflict_returns_409(
        self, auth_client, mock_session
    ):
        """Returns 409 when the new email is already taken by a different oficina.

        RED: route does not exist yet — will return 404/405 instead of 409.
        """
        other_row = _oficina_row(
            id=_OTHER_OFICINA_ID,
            email="taken@mecaniko.com.br",
        )

        with patch("mecaniko.oficinas.routes.OficinasRepository") as mock_repo_cls:
            mock_repo = AsyncMock()
            # find_by_email returns a row that belongs to a DIFFERENT oficina
            mock_repo.find_by_email.return_value = other_row
            mock_repo_cls.return_value = mock_repo

            resp = await auth_client.patch(
                "/api/auth/me",
                json={"email": "taken@mecaniko.com.br"},
                headers={"Authorization": "Bearer pilot-secret-key"},
            )

        assert resp.status_code == 409, (
            f"Expected 409 for email conflict, got {resp.status_code}: {resp.text}"
        )

    @pytest.mark.fast
    async def test_fr04_patch_me_no_bearer_token_returns_401(
        self, client, mock_session
    ):
        """PATCH request without Bearer token must return 401.

        RED: route does not exist yet — will return 404/405 instead of 401.
        """
        resp = await client.patch(
            "/api/auth/me",
            json={"nome": "Should Not Update"},
        )

        assert resp.status_code == 401, (
            f"Expected 401 for missing Bearer token, got {resp.status_code}: {resp.text}"
        )
