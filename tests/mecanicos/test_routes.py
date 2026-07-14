"""Failing tests for mechanic onboarding routes (FR-01, FR-02, FR-04 of Module 7).

RED by design.
- POST /api/mecanicos does not exist yet.
- GET /api/mecanicos does not exist yet.
- PATCH /api/os/{os_id}/mecanico does not exist yet.
- mecaniko.mecanicos.routes module does not exist yet.
- MecanicoRepository, MecanicoResponse do not exist yet.

All tests will fail with 404/405 (route not found) or ImportError until the
implementer creates the mecanicos module and registers the routes.
"""

from unittest.mock import AsyncMock, MagicMock, patch
from uuid import UUID, uuid4

import pytest
from httpx import ASGITransport, AsyncClient
from mecaniko.api.main import app
from mecaniko.auth import Oficina, get_current_oficina
from mecaniko.os.routes import get_session

# ---------------------------------------------------------------------------
# Constants
# ---------------------------------------------------------------------------

_OFICINA_ID = UUID("00000000-0000-0000-0000-000000000001")
_OTHER_OFICINA_ID = UUID("00000000-0000-0000-0000-000000000099")
_OS_ID = uuid4()
_MECANICO_ID = uuid4()
_PILOT_KEY = "pilot-secret-key"

# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------


def _mecanico_row(
    *,
    nome: str = "João Mecânico",
    especialidade: str = "motor",
    ativo: bool = True,
) -> MagicMock:
    """Build a MagicMock that looks like a MecanicoTable row."""
    row = MagicMock()
    row.id = _MECANICO_ID
    row.nome = nome
    row.especialidade = especialidade
    row.ativo = ativo
    row.oficina_id = _OFICINA_ID
    return row


def _os_row(*, oficina_id: UUID = _OFICINA_ID) -> MagicMock:
    """Build a MagicMock that looks like an OSTable row."""
    row = MagicMock()
    row.id = _OS_ID
    row.oficina_id = oficina_id
    row.numero = "OS-0001"
    row.status = "em_andamento"
    row.mecanico_id = None
    return row


# ---------------------------------------------------------------------------
# Fixtures
# ---------------------------------------------------------------------------


@pytest.fixture
def mock_session():
    return AsyncMock()


@pytest.fixture
def mock_oficina():
    return Oficina(id=_OFICINA_ID, nome="Oficina Piloto")


@pytest.fixture
async def client(mock_session, mock_oficina):
    """AsyncClient with auth and DB session overrides."""
    app.dependency_overrides[get_current_oficina] = lambda: mock_oficina
    app.dependency_overrides[get_session] = lambda: mock_session
    async with AsyncClient(
        transport=ASGITransport(app=app), base_url="http://test"
    ) as c:
        yield c
    app.dependency_overrides.clear()


# ---------------------------------------------------------------------------
# TestCriarMecanico — FR-01: POST /api/mecanicos
# ---------------------------------------------------------------------------


class TestCriarMecanico:
    """POST /api/mecanicos creates a new mechanic for the current oficina.

    RED: the route does not exist yet; MecanicoRepository does not exist yet;
    and MecanicoResponse does not exist yet. All tests will fail with 404/405
    until the implementer adds the module and route handler.
    """

    @pytest.mark.fast
    async def test_fr01_criar_returns_201_with_response_body(self, client, mock_session):
        """POST with valid body returns 201 with id, nome, especialidade, ativo=True.

        RED: route POST /api/mecanicos does not exist (returns 404/405).
        """
        mecanico_row = _mecanico_row()

        with patch("mecaniko.mecanicos.routes.MecanicoRepository") as mock_repo_cls:
            mock_repo = AsyncMock()
            mock_repo.create.return_value = mecanico_row
            mock_repo_cls.return_value = mock_repo

            resp = await client.post(
                "/api/mecanicos",
                json={"nome": "João Mecânico", "especialidade": "motor"},
                headers={"Authorization": f"Bearer {_PILOT_KEY}"},
            )

        assert resp.status_code == 201, (
            f"Expected 201, got {resp.status_code}: {resp.text}"
        )
        data = resp.json()
        assert "id" in data, f"Response must include 'id'. Got keys: {list(data.keys())}"
        assert "nome" in data, f"Response must include 'nome'. Got keys: {list(data.keys())}"
        assert "especialidade" in data, (
            f"Response must include 'especialidade'. Got keys: {list(data.keys())}"
        )
        assert "ativo" in data, f"Response must include 'ativo'. Got keys: {list(data.keys())}"

    @pytest.mark.fast
    async def test_fr01_criar_ativo_defaults_to_true(self, client, mock_session):
        """New mechanic must be created with ativo=True even when not supplied in body.

        RED: route does not exist yet.
        """
        mecanico_row = _mecanico_row(ativo=True)

        with patch("mecaniko.mecanicos.routes.MecanicoRepository") as mock_repo_cls:
            mock_repo = AsyncMock()
            mock_repo.create.return_value = mecanico_row
            mock_repo_cls.return_value = mock_repo

            resp = await client.post(
                "/api/mecanicos",
                json={"nome": "Maria Mecânica", "especialidade": "freios"},
                headers={"Authorization": f"Bearer {_PILOT_KEY}"},
            )

        assert resp.status_code == 201
        data = resp.json()
        assert data["ativo"] is True, (
            f"ativo must default to True, got '{data.get('ativo')}'"
        )

    @pytest.mark.fast
    async def test_fr01_criar_nome_too_short_returns_422(self, client, mock_session):
        """POST body with nome shorter than 2 characters must return 422.

        RED: route does not exist yet — will return 404/405 instead of 422.
        """
        resp = await client.post(
            "/api/mecanicos",
            json={"nome": "X", "especialidade": "motor"},
            headers={"Authorization": f"Bearer {_PILOT_KEY}"},
        )

        assert resp.status_code == 422, (
            f"Expected 422 for nome shorter than 2 chars, got {resp.status_code}: {resp.text}"
        )

    @pytest.mark.fast
    async def test_fr01_criar_missing_nome_returns_422(self, client, mock_session):
        """POST body without nome must return 422 Unprocessable Entity.

        RED: route does not exist yet — will return 404/405 instead of 422.
        """
        resp = await client.post(
            "/api/mecanicos",
            json={"especialidade": "motor"},
            headers={"Authorization": f"Bearer {_PILOT_KEY}"},
        )

        assert resp.status_code == 422, (
            f"Expected 422 for missing nome, got {resp.status_code}: {resp.text}"
        )

    @pytest.mark.fast
    async def test_fr01_criar_id_is_uuid(self, client, mock_session):
        """The id field in the response must be a valid UUID string.

        RED: route does not exist yet.
        """
        mecanico_row = _mecanico_row()

        with patch("mecaniko.mecanicos.routes.MecanicoRepository") as mock_repo_cls:
            mock_repo = AsyncMock()
            mock_repo.create.return_value = mecanico_row
            mock_repo_cls.return_value = mock_repo

            resp = await client.post(
                "/api/mecanicos",
                json={"nome": "Carlos Silva", "especialidade": "elétrica"},
                headers={"Authorization": f"Bearer {_PILOT_KEY}"},
            )

        assert resp.status_code == 201
        data = resp.json()
        # Will raise ValueError if the id is not a valid UUID
        UUID(data["id"])


# ---------------------------------------------------------------------------
# TestListarMecanicos — FR-02: GET /api/mecanicos
# ---------------------------------------------------------------------------


class TestListarMecanicos:
    """GET /api/mecanicos returns all mechanics for the current oficina.

    RED: the route does not exist yet; MecanicoRepository does not exist yet.
    All tests will fail with 404/405 until the implementer adds the route handler.
    """

    @pytest.mark.fast
    async def test_fr02_listar_returns_200_with_list(self, client, mock_session):
        """Returns HTTP 200 with a list of 2 mechanics when the oficina has mechanics.

        RED: the route GET /api/mecanicos does not exist (returns 404/405).
        """
        mecanicos = [
            _mecanico_row(nome="João Mecânico", especialidade="motor"),
            _mecanico_row(nome="Maria Mecânica", especialidade="freios"),
        ]

        with patch("mecaniko.mecanicos.routes.MecanicoRepository") as mock_repo_cls:
            mock_repo = AsyncMock()
            mock_repo.list_by_oficina.return_value = mecanicos
            mock_repo_cls.return_value = mock_repo

            resp = await client.get(
                "/api/mecanicos",
                headers={"Authorization": f"Bearer {_PILOT_KEY}"},
            )

        assert resp.status_code == 200, (
            f"Expected 200, got {resp.status_code}: {resp.text}"
        )
        data = resp.json()
        assert isinstance(data, list), f"Response must be a list, got {type(data)}"
        assert len(data) == 2, f"Expected 2 mechanics, got {len(data)}"

    @pytest.mark.fast
    async def test_fr02_listar_empty_when_no_mechanics(self, client, mock_session):
        """Returns HTTP 200 with an empty list [] when no mechanics exist.

        RED: the route does not exist yet.
        """
        with patch("mecaniko.mecanicos.routes.MecanicoRepository") as mock_repo_cls:
            mock_repo = AsyncMock()
            mock_repo.list_by_oficina.return_value = []
            mock_repo_cls.return_value = mock_repo

            resp = await client.get(
                "/api/mecanicos",
                headers={"Authorization": f"Bearer {_PILOT_KEY}"},
            )

        assert resp.status_code == 200, (
            f"Expected 200, got {resp.status_code}: {resp.text}"
        )
        data = resp.json()
        assert data == [], f"Expected empty list, got {data}"

    @pytest.mark.fast
    async def test_fr02_listar_items_have_required_fields(self, client, mock_session):
        """Each mechanic in the response must have id, nome, especialidade, ativo fields.

        RED: the route does not exist yet.
        """
        mecanicos = [_mecanico_row()]

        with patch("mecaniko.mecanicos.routes.MecanicoRepository") as mock_repo_cls:
            mock_repo = AsyncMock()
            mock_repo.list_by_oficina.return_value = mecanicos
            mock_repo_cls.return_value = mock_repo

            resp = await client.get(
                "/api/mecanicos",
                headers={"Authorization": f"Bearer {_PILOT_KEY}"},
            )

        assert resp.status_code == 200
        data = resp.json()
        required_fields = {"id", "nome", "especialidade", "ativo"}
        for item in data:
            missing = required_fields - set(item.keys())
            assert not missing, (
                f"Mechanic item is missing required fields: {missing}. Got: {list(item.keys())}"
            )


# ---------------------------------------------------------------------------
# TestAtribuirMecanico — FR-04: PATCH /api/os/{os_id}/mecanico
# ---------------------------------------------------------------------------


class TestAtribuirMecanico:
    """PATCH /api/os/{os_id}/mecanico assigns or unassigns a mechanic from an OS.

    RED: the route does not exist yet; neither does the mecanico assignment logic
    in OSRepository. All tests will fail with 404/405 until the implementer adds
    the route handler.
    """

    @pytest.mark.fast
    async def test_fr04_atribuir_mecanico_returns_200(self, client, mock_session):
        """PATCH with a valid mecanico_id returns 200 with mecanico_id in the body.

        RED: route PATCH /api/os/{os_id}/mecanico does not exist (returns 404/405).
        """
        os_row = _os_row()

        with (
            patch("mecaniko.os.routes.OSRepository") as mock_os_repo_cls,
            patch("mecaniko.os.routes.MecanicoRepository") as mock_mec_repo_cls,
        ):
            mock_os_repo = AsyncMock()
            mock_os_repo.find_by_id.return_value = os_row
            mock_os_repo.set_mecanico.return_value = None
            mock_os_repo_cls.return_value = mock_os_repo

            mock_mec_repo = AsyncMock()
            # Mechanic must belong to the requesting oficina (tenant scope).
            mock_mec_repo.find_by_id.return_value = _mecanico_row()
            mock_mec_repo_cls.return_value = mock_mec_repo

            resp = await client.patch(
                f"/api/os/{_OS_ID}/mecanico",
                json={"mecanico_id": str(_MECANICO_ID)},
                headers={"Authorization": f"Bearer {_PILOT_KEY}"},
            )

        assert resp.status_code == 200, (
            f"Expected 200, got {resp.status_code}: {resp.text}"
        )
        data = resp.json()
        assert "mecanico_id" in data, (
            f"Response must include 'mecanico_id'. Got keys: {list(data.keys())}"
        )
        assert str(data["mecanico_id"]) == str(_MECANICO_ID), (
            f"mecanico_id in response must match the request. "
            f"Expected '{_MECANICO_ID}', got '{data.get('mecanico_id')}'"
        )

    @pytest.mark.fast
    async def test_fr04_desatribuir_mecanico_null_returns_200(self, client, mock_session):
        """PATCH with mecanico_id=null unassigns the mechanic — returns 200 with mecanico_id=null.

        RED: route does not exist yet.
        """
        os_row = _os_row()

        with (
            patch("mecaniko.os.routes.OSRepository") as mock_os_repo_cls,
            patch("mecaniko.os.routes.MecanicoRepository") as mock_mec_repo_cls,
        ):
            mock_os_repo = AsyncMock()
            mock_os_repo.find_by_id.return_value = os_row
            mock_os_repo.set_mecanico.return_value = None
            mock_os_repo_cls.return_value = mock_os_repo

            mock_mec_repo = AsyncMock()
            mock_mec_repo_cls.return_value = mock_mec_repo

            resp = await client.patch(
                f"/api/os/{_OS_ID}/mecanico",
                json={"mecanico_id": None},
                headers={"Authorization": f"Bearer {_PILOT_KEY}"},
            )

        assert resp.status_code == 200, (
            f"Expected 200 for null unassign, got {resp.status_code}: {resp.text}"
        )
        data = resp.json()
        assert "mecanico_id" in data, (
            f"Response must include 'mecanico_id'. Got keys: {list(data.keys())}"
        )
        assert data["mecanico_id"] is None, (
            f"mecanico_id must be null when unassigning. Got '{data.get('mecanico_id')}'"
        )

    @pytest.mark.fast
    async def test_fr04_os_not_found_returns_404(self, client, mock_session):
        """Returns 404 when the os_id does not belong to the oficina.

        The route must call OSRepository.find_by_id — asserting the mock was called
        confirms a real 404 (not just a missing route).

        RED: route does not exist yet, so find_by_id is never called.
        """
        with (
            patch("mecaniko.os.routes.OSRepository") as mock_os_repo_cls,
            patch("mecaniko.os.routes.MecanicoRepository") as mock_mec_repo_cls,
        ):
            mock_os_repo = AsyncMock()
            mock_os_repo.find_by_id.return_value = None
            mock_os_repo_cls.return_value = mock_os_repo

            mock_mec_repo = AsyncMock()
            mock_mec_repo_cls.return_value = mock_mec_repo

            resp = await client.patch(
                f"/api/os/{_OS_ID}/mecanico",
                json={"mecanico_id": str(_MECANICO_ID)},
                headers={"Authorization": f"Bearer {_PILOT_KEY}"},
            )

        assert resp.status_code == 404, (
            f"Expected 404 for unknown OS, got {resp.status_code}: {resp.text}"
        )
        mock_os_repo.find_by_id.assert_called_once()

    @pytest.mark.fast
    async def test_fr04_wrong_oficina_returns_404(self, client, mock_session):
        """Returns 404 when the OS belongs to a different oficina.

        The route must call OSRepository.find_by_id and check ownership — asserting
        the mock was called confirms the ownership check is real.

        RED: route does not exist yet, so find_by_id is never called.
        """
        os_row = _os_row(oficina_id=_OTHER_OFICINA_ID)

        with (
            patch("mecaniko.os.routes.OSRepository") as mock_os_repo_cls,
            patch("mecaniko.os.routes.MecanicoRepository") as mock_mec_repo_cls,
        ):
            mock_os_repo = AsyncMock()
            mock_os_repo.find_by_id.return_value = os_row
            mock_os_repo_cls.return_value = mock_os_repo

            mock_mec_repo = AsyncMock()
            mock_mec_repo_cls.return_value = mock_mec_repo

            resp = await client.patch(
                f"/api/os/{_OS_ID}/mecanico",
                json={"mecanico_id": str(_MECANICO_ID)},
                headers={"Authorization": f"Bearer {_PILOT_KEY}"},
            )

        assert resp.status_code == 404, (
            f"Expected 404 for wrong oficina, got {resp.status_code}: {resp.text}"
        )
        mock_os_repo.find_by_id.assert_called_once()

    @pytest.mark.fast
    async def test_fr04_mecanico_from_other_oficina_returns_422(self, client, mock_session):
        """A mechanic belonging to another oficina must not be assignable — even
        when the OS itself is owned by the caller. Guards the L-4 cross-tenant
        mechanic-reference fix."""
        os_row = _os_row()  # owned by _OFICINA_ID (the caller)
        foreign_mec = _mecanico_row()
        foreign_mec.oficina_id = _OTHER_OFICINA_ID

        with (
            patch("mecaniko.os.routes.OSRepository") as mock_os_repo_cls,
            patch("mecaniko.os.routes.MecanicoRepository") as mock_mec_repo_cls,
        ):
            mock_os_repo = AsyncMock()
            mock_os_repo.find_by_id.return_value = os_row
            mock_os_repo_cls.return_value = mock_os_repo

            mock_mec_repo = AsyncMock()
            mock_mec_repo.find_by_id.return_value = foreign_mec
            mock_mec_repo_cls.return_value = mock_mec_repo

            resp = await client.patch(
                f"/api/os/{_OS_ID}/mecanico",
                json={"mecanico_id": str(_MECANICO_ID)},
                headers={"Authorization": f"Bearer {_PILOT_KEY}"},
            )

        assert resp.status_code == 422, (
            f"Expected 422 for foreign mechanic, got {resp.status_code}: {resp.text}"
        )

    @pytest.mark.fast
    async def test_fr04_invalid_uuid_returns_422(self, client, mock_session):
        """PATCH body with a non-UUID string for mecanico_id must return 422.

        RED: route does not exist yet — will return 404/405 instead of 422.
        """
        resp = await client.patch(
            f"/api/os/{_OS_ID}/mecanico",
            json={"mecanico_id": "not-a-valid-uuid"},
            headers={"Authorization": f"Bearer {_PILOT_KEY}"},
        )

        assert resp.status_code == 422, (
            f"Expected 422 for invalid UUID, got {resp.status_code}: {resp.text}"
        )
