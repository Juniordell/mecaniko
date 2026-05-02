"""Failing tests for lembrete routes (FR-03 and FR-04).

RED by design.
- LembreteRepository has no list_by_os or find_by_id_with_os methods.
- The routes GET /api/os/{os_id}/lembretes and DELETE /api/lembretes/{id} do not
  exist yet in mecaniko.os.routes.

All tests in this module will fail with AttributeError or 404/405 until the
implementer adds the methods and route handlers.
"""

from datetime import datetime, timedelta, timezone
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
_PILOT_KEY = "pilot-secret-key"

# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------


def _lembrete_row(*, dias: int, enviado: bool = False, cancelado: bool = False) -> MagicMock:
    """Build a MagicMock that looks like a LembreteRevisaoTable row."""
    row = MagicMock()
    row.id = uuid4()
    row.os_id = _OS_ID
    row.dias = dias
    row.enviar_em = datetime.now(timezone.utc) + timedelta(days=dias)
    row.enviado = enviado
    row.enviado_em = datetime.now(timezone.utc) if enviado else None
    row.cancelado = cancelado
    row.veiculo_descricao = "Gol 2018"
    return row


def _os_row(*, oficina_id: UUID = _OFICINA_ID) -> MagicMock:
    """Build a MagicMock that looks like an OSTable row."""
    row = MagicMock()
    row.id = _OS_ID
    row.oficina_id = oficina_id
    row.numero = "OS-0001"
    row.status = "concluida"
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
# TestGetLembretes — FR-03: GET /api/os/{os_id}/lembretes
# ---------------------------------------------------------------------------


class TestGetLembretes:
    """GET /api/os/{os_id}/lembretes returns lembrete list for an OS owned by the oficina.

    RED: the route does not exist yet; OSRepository has no list_by_os; and
    LembreteRepository has no list_by_os method.
    """

    @pytest.mark.fast
    async def test_get_lembretes_returns_list(self, client, mock_session):
        """Returns HTTP 200 with a list of 3 lembrete items for a valid OS.

        RED: the route /api/os/{os_id}/lembretes does not exist (returns 404/405).
        """
        os_row = _os_row()
        lembretes = [_lembrete_row(dias=30), _lembrete_row(dias=60), _lembrete_row(dias=90)]

        with (
            patch("mecaniko.os.routes.OSRepository") as mock_os_repo_cls,
            patch("mecaniko.os.routes.LembreteRepository") as mock_lembrete_repo_cls,
        ):
            mock_os_repo = AsyncMock()
            mock_os_repo.find_by_id.return_value = os_row
            mock_os_repo_cls.return_value = mock_os_repo

            mock_lembrete_repo = AsyncMock()
            mock_lembrete_repo.list_by_os.return_value = lembretes
            mock_lembrete_repo_cls.return_value = mock_lembrete_repo

            resp = await client.get(
                f"/api/os/{_OS_ID}/lembretes",
                headers={"Authorization": f"Bearer {_PILOT_KEY}"},
            )

        assert resp.status_code == 200, f"Expected 200, got {resp.status_code}: {resp.text}"
        data = resp.json()
        assert len(data) == 3, f"Expected 3 lembretes, got {len(data)}"

    @pytest.mark.fast
    async def test_get_lembretes_includes_cancelado_field(self, client, mock_session):
        """Each item in the response must include a 'cancelado' key.

        RED: the route does not exist yet, so this field cannot be present.
        """
        os_row = _os_row()
        lembretes = [_lembrete_row(dias=30, cancelado=True), _lembrete_row(dias=60)]

        with (
            patch("mecaniko.os.routes.OSRepository") as mock_os_repo_cls,
            patch("mecaniko.os.routes.LembreteRepository") as mock_lembrete_repo_cls,
        ):
            mock_os_repo = AsyncMock()
            mock_os_repo.find_by_id.return_value = os_row
            mock_os_repo_cls.return_value = mock_os_repo

            mock_lembrete_repo = AsyncMock()
            mock_lembrete_repo.list_by_os.return_value = lembretes
            mock_lembrete_repo_cls.return_value = mock_lembrete_repo

            resp = await client.get(
                f"/api/os/{_OS_ID}/lembretes",
                headers={"Authorization": f"Bearer {_PILOT_KEY}"},
            )

        assert resp.status_code == 200
        data = resp.json()
        for item in data:
            assert "cancelado" in item, (
                f"Each lembrete must have a 'cancelado' field. Got keys: {list(item.keys())}"
            )

    @pytest.mark.fast
    async def test_get_lembretes_os_not_found_returns_404(self, client, mock_session):
        """Returns 404 when the OS does not exist.

        The route must exist and call OSRepository.find_by_id — confirmed by asserting
        the mock was called. This distinguishes a genuine implementation from a missing
        route that coincidentally returns 404.

        RED: the route does not exist yet, so find_by_id is never called.
        """
        with patch("mecaniko.os.routes.OSRepository") as mock_os_repo_cls:
            mock_os_repo = AsyncMock()
            mock_os_repo.find_by_id.return_value = None
            mock_os_repo_cls.return_value = mock_os_repo

            resp = await client.get(
                f"/api/os/{_OS_ID}/lembretes",
                headers={"Authorization": f"Bearer {_PILOT_KEY}"},
            )

        assert resp.status_code == 404, (
            f"Expected 404 for unknown OS, got {resp.status_code}: {resp.text}"
        )
        # The route must have actually queried the repository — not just "route not found"
        mock_os_repo.find_by_id.assert_called_once()

    @pytest.mark.fast
    async def test_get_lembretes_wrong_oficina_returns_404(self, client, mock_session):
        """Returns 404 when the OS belongs to a different oficina.

        The route must exist and call OSRepository.find_by_id — confirmed by asserting
        the mock was called.

        RED: the route does not exist yet, so find_by_id is never called.
        """
        os_row = _os_row(oficina_id=_OTHER_OFICINA_ID)

        with patch("mecaniko.os.routes.OSRepository") as mock_os_repo_cls:
            mock_os_repo = AsyncMock()
            mock_os_repo.find_by_id.return_value = os_row
            mock_os_repo_cls.return_value = mock_os_repo

            resp = await client.get(
                f"/api/os/{_OS_ID}/lembretes",
                headers={"Authorization": f"Bearer {_PILOT_KEY}"},
            )

        assert resp.status_code == 404, (
            f"Expected 404 for wrong oficina, got {resp.status_code}: {resp.text}"
        )
        # The route must have actually queried the repository
        mock_os_repo.find_by_id.assert_called_once()


# ---------------------------------------------------------------------------
# TestDeleteLembrete — FR-04: DELETE /api/lembretes/{id}
# ---------------------------------------------------------------------------


class TestDeleteLembrete:
    """DELETE /api/lembretes/{id} cancels a pending lembrete.

    RED: the route does not exist yet, and LembreteRepository has no
    find_by_id_with_os or cancel methods.
    """

    @pytest.mark.fast
    async def test_cancel_pending_lembrete_returns_200(self, client, mock_session):
        """Cancelling a pending (not sent, not cancelled) lembrete returns 200 with
        'cancelado': true in the response body.

        RED: the DELETE /api/lembretes/{id} route does not exist.
        """
        lembrete_id = uuid4()
        lembrete = _lembrete_row(dias=30, enviado=False, cancelado=False)
        lembrete.id = lembrete_id

        os_mock = MagicMock()
        os_mock.oficina_id = _OFICINA_ID
        lembrete.os = os_mock

        with patch("mecaniko.os.routes.LembreteRepository") as mock_lembrete_repo_cls:
            mock_lembrete_repo = AsyncMock()
            mock_lembrete_repo.find_by_id_with_os.return_value = lembrete
            mock_lembrete_repo.cancel = AsyncMock()
            mock_lembrete_repo_cls.return_value = mock_lembrete_repo

            resp = await client.delete(
                f"/api/lembretes/{lembrete_id}",
                headers={"Authorization": f"Bearer {_PILOT_KEY}"},
            )

        assert resp.status_code == 200, (
            f"Expected 200 for pending cancel, got {resp.status_code}: {resp.text}"
        )
        data = resp.json()
        assert data.get("cancelado") is True, (
            f"Response must have 'cancelado': true. Got: {data}"
        )

    @pytest.mark.fast
    async def test_cancel_already_sent_returns_409(self, client, mock_session):
        """Cancelling an already-sent lembrete returns 409 Conflict.

        RED: the route does not exist yet.
        """
        lembrete_id = uuid4()
        lembrete = _lembrete_row(dias=30, enviado=True, cancelado=False)
        lembrete.id = lembrete_id

        os_mock = MagicMock()
        os_mock.oficina_id = _OFICINA_ID
        lembrete.os = os_mock

        with patch("mecaniko.os.routes.LembreteRepository") as mock_lembrete_repo_cls:
            mock_lembrete_repo = AsyncMock()
            mock_lembrete_repo.find_by_id_with_os.return_value = lembrete
            mock_lembrete_repo_cls.return_value = mock_lembrete_repo

            resp = await client.delete(
                f"/api/lembretes/{lembrete_id}",
                headers={"Authorization": f"Bearer {_PILOT_KEY}"},
            )

        assert resp.status_code == 409, (
            f"Expected 409 for already-sent lembrete, got {resp.status_code}: {resp.text}"
        )

    @pytest.mark.fast
    async def test_cancel_already_cancelled_is_idempotent(self, client, mock_session):
        """Cancelling an already-cancelled lembrete is idempotent — returns 200, no
        second cancel call.

        RED: the route does not exist yet.
        """
        lembrete_id = uuid4()
        lembrete = _lembrete_row(dias=30, enviado=False, cancelado=True)
        lembrete.id = lembrete_id

        os_mock = MagicMock()
        os_mock.oficina_id = _OFICINA_ID
        lembrete.os = os_mock

        with patch("mecaniko.os.routes.LembreteRepository") as mock_lembrete_repo_cls:
            mock_lembrete_repo = AsyncMock()
            mock_lembrete_repo.find_by_id_with_os.return_value = lembrete
            mock_lembrete_repo.cancel = AsyncMock()
            mock_lembrete_repo_cls.return_value = mock_lembrete_repo

            resp = await client.delete(
                f"/api/lembretes/{lembrete_id}",
                headers={"Authorization": f"Bearer {_PILOT_KEY}"},
            )

        assert resp.status_code == 200, (
            f"Expected 200 (idempotent) for already-cancelled, got {resp.status_code}: {resp.text}"
        )
        # cancel must NOT be called a second time for an already-cancelled lembrete
        mock_lembrete_repo.cancel.assert_not_called()

    @pytest.mark.fast
    async def test_cancel_wrong_oficina_returns_404(self, client, mock_session):
        """Cancelling a lembrete belonging to a different oficina returns 404.

        RED: the route does not exist yet.
        """
        lembrete_id = uuid4()
        lembrete = _lembrete_row(dias=30, enviado=False, cancelado=False)
        lembrete.id = lembrete_id

        os_mock = MagicMock()
        os_mock.oficina_id = _OTHER_OFICINA_ID
        lembrete.os = os_mock

        with patch("mecaniko.os.routes.LembreteRepository") as mock_lembrete_repo_cls:
            mock_lembrete_repo = AsyncMock()
            mock_lembrete_repo.find_by_id_with_os.return_value = lembrete
            mock_lembrete_repo_cls.return_value = mock_lembrete_repo

            resp = await client.delete(
                f"/api/lembretes/{lembrete_id}",
                headers={"Authorization": f"Bearer {_PILOT_KEY}"},
            )

        assert resp.status_code == 404, (
            f"Expected 404 for wrong oficina, got {resp.status_code}: {resp.text}"
        )

    @pytest.mark.fast
    async def test_cancel_not_found_returns_404(self, client, mock_session):
        """Cancelling a non-existent lembrete returns 404.

        RED: the route does not exist yet.
        """
        lembrete_id = uuid4()

        with patch("mecaniko.os.routes.LembreteRepository") as mock_lembrete_repo_cls:
            mock_lembrete_repo = AsyncMock()
            mock_lembrete_repo.find_by_id_with_os.return_value = None
            mock_lembrete_repo_cls.return_value = mock_lembrete_repo

            resp = await client.delete(
                f"/api/lembretes/{lembrete_id}",
                headers={"Authorization": f"Bearer {_PILOT_KEY}"},
            )

        assert resp.status_code == 404, (
            f"Expected 404 for non-existent lembrete, got {resp.status_code}: {resp.text}"
        )
