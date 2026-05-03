"""Failing tests for parts quotation routes (FR-01 and FR-04 of Module 3).

RED by design.
- The route GET /api/os/{os_id}/cotacao does not exist yet.
- The route POST /api/os/{os_id}/cotacao/pedir does not exist yet.
- No CotacaoRepository, CotacaoService, or mecanizou stub exists yet.

All tests will fail with 404/405 (route not found) until the implementer
adds the route handlers to src/mecaniko/os/routes.py.
"""

from decimal import Decimal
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

_SEARCH_QUERY = "filtro oleo"
_PART_NUMBER = "FO-5W30-1L"
_SUPPLIER_NAME = "AutoPeças BR"
_PART_DESCRIPTION = "Filtro de óleo 5W30"
_PRICE = "45.00"

# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------


def _os_row(*, oficina_id: UUID = _OFICINA_ID) -> MagicMock:
    """Build a MagicMock that looks like an OSTable row."""
    row = MagicMock()
    row.id = _OS_ID
    row.oficina_id = oficina_id
    row.numero = "OS-0001"
    row.status = "em_andamento"
    return row


def _cotacao_result(*, part_description: str | None = None) -> MagicMock:
    """Build a MagicMock that looks like a single CotacaoResult item."""
    result = MagicMock()
    result.supplier_name = _SUPPLIER_NAME
    result.part_description = part_description or f"Filtro de óleo {_SEARCH_QUERY}"
    result.part_number = _PART_NUMBER
    result.price = Decimal(_PRICE)
    result.availability = "em_estoque"
    return result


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
# TestGetCotacao — FR-01: GET /api/os/{os_id}/cotacao?q=...
# ---------------------------------------------------------------------------


class TestGetCotacao:
    """GET /api/os/{os_id}/cotacao?q=... returns supplier quotation results.

    RED: the route does not exist yet; OSRepository has no ownership check
    wired to this endpoint; and the mecanizou stub that produces quotation
    results does not exist.
    """

    @pytest.mark.fast
    async def test_get_cotacao_returns_200_with_results(self, client, mock_session):
        """Returns HTTP 200 with a CotacaoResponse body containing query,
        os_id, and results (list of 3 items).

        RED: the route GET /api/os/{os_id}/cotacao does not exist (returns 404/405).
        """
        os_row = _os_row()
        results = [
            _cotacao_result(part_description=f"Filtro de óleo {_SEARCH_QUERY} 1L"),
            _cotacao_result(part_description=f"Filtro de óleo {_SEARCH_QUERY} 2L"),
            _cotacao_result(part_description=f"Filtro de óleo {_SEARCH_QUERY} semi-sintético"),
        ]

        with (
            patch("mecaniko.os.routes.OSRepository") as mock_os_repo_cls,
            patch("mecaniko.os.routes.CotacaoService") as mock_cotacao_service_cls,
        ):
            mock_os_repo = AsyncMock()
            mock_os_repo.find_by_id.return_value = os_row
            mock_os_repo_cls.return_value = mock_os_repo

            mock_cotacao_service = AsyncMock()
            mock_cotacao_service.buscar.return_value = results
            mock_cotacao_service_cls.return_value = mock_cotacao_service

            resp = await client.get(
                f"/api/os/{_OS_ID}/cotacao",
                params={"q": _SEARCH_QUERY},
                headers={"Authorization": f"Bearer {_PILOT_KEY}"},
            )

        assert resp.status_code == 200, (
            f"Expected 200, got {resp.status_code}: {resp.text}"
        )
        data = resp.json()
        assert "query" in data, f"Response must include 'query'. Got keys: {list(data.keys())}"
        assert "os_id" in data, f"Response must include 'os_id'. Got keys: {list(data.keys())}"
        assert "results" in data, f"Response must include 'results'. Got keys: {list(data.keys())}"
        assert len(data["results"]) == 3, (
            f"Expected 3 results, got {len(data['results'])}"
        )

    @pytest.mark.fast
    async def test_get_cotacao_query_echoed_in_response(self, client, mock_session):
        """The 'query' field in the response must equal the ?q= parameter value.

        RED: route does not exist yet.
        """
        os_row = _os_row()
        results = [_cotacao_result()]

        with (
            patch("mecaniko.os.routes.OSRepository") as mock_os_repo_cls,
            patch("mecaniko.os.routes.CotacaoService") as mock_cotacao_service_cls,
        ):
            mock_os_repo = AsyncMock()
            mock_os_repo.find_by_id.return_value = os_row
            mock_os_repo_cls.return_value = mock_os_repo

            mock_cotacao_service = AsyncMock()
            mock_cotacao_service.buscar.return_value = results
            mock_cotacao_service_cls.return_value = mock_cotacao_service

            resp = await client.get(
                f"/api/os/{_OS_ID}/cotacao",
                params={"q": _SEARCH_QUERY},
                headers={"Authorization": f"Bearer {_PILOT_KEY}"},
            )

        assert resp.status_code == 200
        data = resp.json()
        assert data["query"] == _SEARCH_QUERY, (
            f"Response 'query' must equal the search param. "
            f"Expected '{_SEARCH_QUERY}', got '{data.get('query')}'"
        )

    @pytest.mark.fast
    async def test_get_cotacao_result_fields_present(self, client, mock_session):
        """Each result item must contain supplier_name, part_description,
        part_number, price, and availability.

        RED: route does not exist yet.
        """
        os_row = _os_row()
        results = [_cotacao_result()]

        with (
            patch("mecaniko.os.routes.OSRepository") as mock_os_repo_cls,
            patch("mecaniko.os.routes.CotacaoService") as mock_cotacao_service_cls,
        ):
            mock_os_repo = AsyncMock()
            mock_os_repo.find_by_id.return_value = os_row
            mock_os_repo_cls.return_value = mock_os_repo

            mock_cotacao_service = AsyncMock()
            mock_cotacao_service.buscar.return_value = results
            mock_cotacao_service_cls.return_value = mock_cotacao_service

            resp = await client.get(
                f"/api/os/{_OS_ID}/cotacao",
                params={"q": _SEARCH_QUERY},
                headers={"Authorization": f"Bearer {_PILOT_KEY}"},
            )

        assert resp.status_code == 200
        data = resp.json()
        required_fields = {
            "supplier_name", "part_description", "part_number", "price", "availability"
        }
        for item in data["results"]:
            missing = required_fields - set(item.keys())
            assert not missing, (
                f"Result item is missing required fields: {missing}. Got: {list(item.keys())}"
            )

    @pytest.mark.fast
    async def test_get_cotacao_part_description_contains_query(self, client, mock_session):
        """Each result's part_description should contain the search query
        (stub behaviour from mecanizou service).

        RED: route does not exist yet.
        """
        os_row = _os_row()
        results = [
            _cotacao_result(part_description=f"{_SEARCH_QUERY} 1L sintético"),
            _cotacao_result(part_description=f"{_SEARCH_QUERY} 2L convencional"),
            _cotacao_result(part_description=f"original {_SEARCH_QUERY} 1L"),
        ]

        with (
            patch("mecaniko.os.routes.OSRepository") as mock_os_repo_cls,
            patch("mecaniko.os.routes.CotacaoService") as mock_cotacao_service_cls,
        ):
            mock_os_repo = AsyncMock()
            mock_os_repo.find_by_id.return_value = os_row
            mock_os_repo_cls.return_value = mock_os_repo

            mock_cotacao_service = AsyncMock()
            mock_cotacao_service.buscar.return_value = results
            mock_cotacao_service_cls.return_value = mock_cotacao_service

            resp = await client.get(
                f"/api/os/{_OS_ID}/cotacao",
                params={"q": _SEARCH_QUERY},
                headers={"Authorization": f"Bearer {_PILOT_KEY}"},
            )

        assert resp.status_code == 200
        data = resp.json()
        for item in data["results"]:
            assert _SEARCH_QUERY in item["part_description"], (
                f"part_description '{item['part_description']}' "
                f"must contain the query '{_SEARCH_QUERY}'"
            )

    @pytest.mark.fast
    async def test_get_cotacao_os_not_found_returns_404(self, client, mock_session):
        """Returns 404 when the OS does not exist.

        The route must call OSRepository.find_by_id — asserting the mock was
        called confirms it is a real 404, not just a missing route.

        RED: route does not exist yet, so find_by_id is never called.
        """
        with patch("mecaniko.os.routes.OSRepository") as mock_os_repo_cls:
            mock_os_repo = AsyncMock()
            mock_os_repo.find_by_id.return_value = None
            mock_os_repo_cls.return_value = mock_os_repo

            resp = await client.get(
                f"/api/os/{_OS_ID}/cotacao",
                params={"q": _SEARCH_QUERY},
                headers={"Authorization": f"Bearer {_PILOT_KEY}"},
            )

        assert resp.status_code == 404, (
            f"Expected 404 for unknown OS, got {resp.status_code}: {resp.text}"
        )
        mock_os_repo.find_by_id.assert_called_once()

    @pytest.mark.fast
    async def test_get_cotacao_wrong_oficina_returns_404(self, client, mock_session):
        """Returns 404 when the OS belongs to a different oficina.

        The route must call OSRepository.find_by_id — asserting the mock was
        called confirms the ownership check is real.

        RED: route does not exist yet, so find_by_id is never called.
        """
        os_row = _os_row(oficina_id=_OTHER_OFICINA_ID)

        with patch("mecaniko.os.routes.OSRepository") as mock_os_repo_cls:
            mock_os_repo = AsyncMock()
            mock_os_repo.find_by_id.return_value = os_row
            mock_os_repo_cls.return_value = mock_os_repo

            resp = await client.get(
                f"/api/os/{_OS_ID}/cotacao",
                params={"q": _SEARCH_QUERY},
                headers={"Authorization": f"Bearer {_PILOT_KEY}"},
            )

        assert resp.status_code == 404, (
            f"Expected 404 for wrong oficina, got {resp.status_code}: {resp.text}"
        )
        mock_os_repo.find_by_id.assert_called_once()

    @pytest.mark.fast
    async def test_get_cotacao_os_id_in_response(self, client, mock_session):
        """The 'os_id' field in the response must equal the os_id path parameter.

        RED: route does not exist yet.
        """
        os_row = _os_row()
        results = [_cotacao_result()]

        with (
            patch("mecaniko.os.routes.OSRepository") as mock_os_repo_cls,
            patch("mecaniko.os.routes.CotacaoService") as mock_cotacao_service_cls,
        ):
            mock_os_repo = AsyncMock()
            mock_os_repo.find_by_id.return_value = os_row
            mock_os_repo_cls.return_value = mock_os_repo

            mock_cotacao_service = AsyncMock()
            mock_cotacao_service.buscar.return_value = results
            mock_cotacao_service_cls.return_value = mock_cotacao_service

            resp = await client.get(
                f"/api/os/{_OS_ID}/cotacao",
                params={"q": _SEARCH_QUERY},
                headers={"Authorization": f"Bearer {_PILOT_KEY}"},
            )

        assert resp.status_code == 200
        data = resp.json()
        assert str(data["os_id"]) == str(_OS_ID), (
            f"Response 'os_id' must equal the path param. "
            f"Expected '{_OS_ID}', got '{data.get('os_id')}'"
        )


# ---------------------------------------------------------------------------
# TestPedirCotacao — FR-04: POST /api/os/{os_id}/cotacao/pedir
# ---------------------------------------------------------------------------


class TestPedirCotacao:
    """POST /api/os/{os_id}/cotacao/pedir places an order for a quoted part.

    RED: the route does not exist yet; no CotacaoService.pedir method exists;
    and the pedido_id generation logic does not exist.
    """

    @pytest.mark.fast
    async def test_pedir_returns_200_with_pedido_id_and_status(self, client, mock_session):
        """POST with a valid body returns 200 with pedido_id and status='solicitado'.

        The pedido_id must follow the pattern PED-{os_numero}-{part_number}.

        RED: route POST /api/os/{os_id}/cotacao/pedir does not exist.
        """
        os_row = _os_row()

        with (
            patch("mecaniko.os.routes.OSRepository") as mock_os_repo_cls,
            patch("mecaniko.os.routes.CotacaoService") as mock_cotacao_service_cls,
        ):
            mock_os_repo = AsyncMock()
            mock_os_repo.find_by_id.return_value = os_row
            mock_os_repo_cls.return_value = mock_os_repo

            mock_cotacao_service = AsyncMock()
            mock_cotacao_service.pedir.return_value = {
                "pedido_id": f"PED-{os_row.numero}-{_PART_NUMBER}",
                "status": "solicitado",
            }
            mock_cotacao_service_cls.return_value = mock_cotacao_service

            resp = await client.post(
                f"/api/os/{_OS_ID}/cotacao/pedir",
                json={
                    "part_number": _PART_NUMBER,
                    "supplier_name": _SUPPLIER_NAME,
                    "part_description": _PART_DESCRIPTION,
                    "price": _PRICE,
                },
                headers={"Authorization": f"Bearer {_PILOT_KEY}"},
            )

        assert resp.status_code == 200, (
            f"Expected 200, got {resp.status_code}: {resp.text}"
        )
        data = resp.json()
        assert "pedido_id" in data, (
            f"Response must include 'pedido_id'. Got keys: {list(data.keys())}"
        )
        assert "status" in data, (
            f"Response must include 'status'. Got keys: {list(data.keys())}"
        )
        assert data["status"] == "solicitado", (
            f"status must be 'solicitado', got '{data.get('status')}'"
        )

    @pytest.mark.fast
    async def test_pedir_pedido_id_follows_pattern(self, client, mock_session):
        """pedido_id in the response must follow the pattern PED-{os_numero}-{part_number}.

        RED: route does not exist yet.
        """
        os_row = _os_row()
        expected_pedido_id = f"PED-{os_row.numero}-{_PART_NUMBER}"

        with (
            patch("mecaniko.os.routes.OSRepository") as mock_os_repo_cls,
            patch("mecaniko.os.routes.CotacaoService") as mock_cotacao_service_cls,
        ):
            mock_os_repo = AsyncMock()
            mock_os_repo.find_by_id.return_value = os_row
            mock_os_repo_cls.return_value = mock_os_repo

            mock_cotacao_service = AsyncMock()
            mock_cotacao_service.pedir.return_value = {
                "pedido_id": expected_pedido_id,
                "status": "solicitado",
            }
            mock_cotacao_service_cls.return_value = mock_cotacao_service

            resp = await client.post(
                f"/api/os/{_OS_ID}/cotacao/pedir",
                json={
                    "part_number": _PART_NUMBER,
                    "supplier_name": _SUPPLIER_NAME,
                    "part_description": _PART_DESCRIPTION,
                    "price": _PRICE,
                },
                headers={"Authorization": f"Bearer {_PILOT_KEY}"},
            )

        assert resp.status_code == 200
        data = resp.json()
        assert data["pedido_id"] == expected_pedido_id, (
            f"pedido_id must be '{expected_pedido_id}', got '{data.get('pedido_id')}'"
        )

    @pytest.mark.fast
    async def test_pedir_calls_service_with_request_body(self, client, mock_session):
        """The route must pass the full request body to CotacaoService.pedir,
        so the service receives part_number, supplier_name, part_description, and price.

        RED: route does not exist yet, so CotacaoService.pedir is never called.
        """
        os_row = _os_row()

        with (
            patch("mecaniko.os.routes.OSRepository") as mock_os_repo_cls,
            patch("mecaniko.os.routes.CotacaoService") as mock_cotacao_service_cls,
        ):
            mock_os_repo = AsyncMock()
            mock_os_repo.find_by_id.return_value = os_row
            mock_os_repo_cls.return_value = mock_os_repo

            mock_cotacao_service = AsyncMock()
            mock_cotacao_service.pedir.return_value = {
                "pedido_id": f"PED-{os_row.numero}-{_PART_NUMBER}",
                "status": "solicitado",
            }
            mock_cotacao_service_cls.return_value = mock_cotacao_service

            resp = await client.post(
                f"/api/os/{_OS_ID}/cotacao/pedir",
                json={
                    "part_number": _PART_NUMBER,
                    "supplier_name": _SUPPLIER_NAME,
                    "part_description": _PART_DESCRIPTION,
                    "price": _PRICE,
                },
                headers={"Authorization": f"Bearer {_PILOT_KEY}"},
            )

        assert resp.status_code == 200
        mock_cotacao_service.pedir.assert_called_once()

    @pytest.mark.fast
    async def test_pedir_os_not_found_returns_404(self, client, mock_session):
        """Returns 404 when the os_id does not exist.

        The route must call OSRepository.find_by_id — asserting the mock was
        called confirms it is a real 404 and not just a missing route.

        RED: route does not exist yet, so find_by_id is never called.
        """
        with patch("mecaniko.os.routes.OSRepository") as mock_os_repo_cls:
            mock_os_repo = AsyncMock()
            mock_os_repo.find_by_id.return_value = None
            mock_os_repo_cls.return_value = mock_os_repo

            resp = await client.post(
                f"/api/os/{_OS_ID}/cotacao/pedir",
                json={
                    "part_number": _PART_NUMBER,
                    "supplier_name": _SUPPLIER_NAME,
                    "part_description": _PART_DESCRIPTION,
                    "price": _PRICE,
                },
                headers={"Authorization": f"Bearer {_PILOT_KEY}"},
            )

        assert resp.status_code == 404, (
            f"Expected 404 for unknown OS, got {resp.status_code}: {resp.text}"
        )
        mock_os_repo.find_by_id.assert_called_once()

    @pytest.mark.fast
    async def test_pedir_wrong_oficina_returns_404(self, client, mock_session):
        """Returns 404 when the OS belongs to a different oficina.

        The route must call OSRepository.find_by_id — asserting the mock was
        called confirms the ownership check is real.

        RED: route does not exist yet, so find_by_id is never called.
        """
        os_row = _os_row(oficina_id=_OTHER_OFICINA_ID)

        with patch("mecaniko.os.routes.OSRepository") as mock_os_repo_cls:
            mock_os_repo = AsyncMock()
            mock_os_repo.find_by_id.return_value = os_row
            mock_os_repo_cls.return_value = mock_os_repo

            resp = await client.post(
                f"/api/os/{_OS_ID}/cotacao/pedir",
                json={
                    "part_number": _PART_NUMBER,
                    "supplier_name": _SUPPLIER_NAME,
                    "part_description": _PART_DESCRIPTION,
                    "price": _PRICE,
                },
                headers={"Authorization": f"Bearer {_PILOT_KEY}"},
            )

        assert resp.status_code == 404, (
            f"Expected 404 for wrong oficina, got {resp.status_code}: {resp.text}"
        )
        mock_os_repo.find_by_id.assert_called_once()

    @pytest.mark.fast
    async def test_pedir_missing_part_number_returns_422(self, client, mock_session):
        """POST body without part_number must be rejected with 422 Unprocessable Entity.

        RED: route does not exist yet — will return 404/405 rather than 422.
        """
        os_row = _os_row()

        with patch("mecaniko.os.routes.OSRepository") as mock_os_repo_cls:
            mock_os_repo = AsyncMock()
            mock_os_repo.find_by_id.return_value = os_row
            mock_os_repo_cls.return_value = mock_os_repo

            resp = await client.post(
                f"/api/os/{_OS_ID}/cotacao/pedir",
                json={
                    # part_number intentionally omitted
                    "supplier_name": _SUPPLIER_NAME,
                    "part_description": _PART_DESCRIPTION,
                    "price": _PRICE,
                },
                headers={"Authorization": f"Bearer {_PILOT_KEY}"},
            )

        assert resp.status_code == 422, (
            f"Expected 422 for missing part_number, got {resp.status_code}: {resp.text}"
        )

    @pytest.mark.fast
    async def test_pedir_missing_supplier_name_returns_422(self, client, mock_session):
        """POST body without supplier_name must be rejected with 422 Unprocessable Entity.

        RED: route does not exist yet — will return 404/405 rather than 422.
        """
        os_row = _os_row()

        with patch("mecaniko.os.routes.OSRepository") as mock_os_repo_cls:
            mock_os_repo = AsyncMock()
            mock_os_repo.find_by_id.return_value = os_row
            mock_os_repo_cls.return_value = mock_os_repo

            resp = await client.post(
                f"/api/os/{_OS_ID}/cotacao/pedir",
                json={
                    "part_number": _PART_NUMBER,
                    # supplier_name intentionally omitted
                    "part_description": _PART_DESCRIPTION,
                    "price": _PRICE,
                },
                headers={"Authorization": f"Bearer {_PILOT_KEY}"},
            )

        assert resp.status_code == 422, (
            f"Expected 422 for missing supplier_name, got {resp.status_code}: {resp.text}"
        )
