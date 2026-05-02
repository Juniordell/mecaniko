"""Failing tests for GET /api/os/{os_id}/pix route (Module 4 — Pix + NFS-e).

RED by design — the GET /api/os/{os_id}/pix route does not exist yet.
All tests will fail with 404/405 or ImportError until the implementer adds
the route to src/mecaniko/os/routes.py and the PixResponse model to
src/mecaniko/os/models.py.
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
_WRONG_OFICINA_ID = UUID("00000000-0000-0000-0000-000000000002")
_OS_ID = uuid4()
_PILOT_KEY = "pilot-secret-key"
_PIX_KEY = "11999999999"

# ---------------------------------------------------------------------------
# Fixtures
# ---------------------------------------------------------------------------


@pytest.fixture
def mock_session():
    return AsyncMock()


@pytest.fixture
def mock_oficina():
    of = Oficina(id=_OFICINA_ID, nome="Oficina Piloto")
    of.pix_key = _PIX_KEY
    of.cnpj = "12.345.678/0001-90"
    return of


@pytest.fixture
async def client(mock_session, mock_oficina):
    """AsyncClient with auth and DB overrides applied to the app."""
    app.dependency_overrides[get_current_oficina] = lambda: mock_oficina
    app.dependency_overrides[get_session] = lambda: mock_session
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as c:
        yield c
    app.dependency_overrides.clear()


# ---------------------------------------------------------------------------
# Helper factories
# ---------------------------------------------------------------------------


def _os_row(
    *,
    status: str = "concluida",
    oficina_id: UUID | None = None,
    total: Decimal = Decimal("125.50"),
    numero: str = "OS-0001",
) -> MagicMock:
    """Build a minimal OS ORM row mock."""
    row = MagicMock()
    row.id = _OS_ID
    row.numero = numero
    row.status = status
    row.oficina_id = oficina_id or _OFICINA_ID
    row.total = total
    row.veiculo_id = uuid4()
    return row


# ---------------------------------------------------------------------------
# TestGetPixHappyPath — GET /api/os/{id}/pix (200)
# ---------------------------------------------------------------------------


class TestGetPixHappyPath:
    """FR-01: GET /api/os/{id}/pix returns 200 with PixResponse for a concluida OS."""

    @pytest.mark.fast
    async def test_get_pix_happy_path_concluida(self, client):
        """OS in 'concluida' status must return 200 with all required PixResponse fields."""
        os_row = _os_row(status="concluida", total=Decimal("125.50"))

        with (
            patch("mecaniko.os.routes.OSRepository") as mock_repo_cls,
            patch("mecaniko.os.routes.build_pix_payload", return_value="000201FAKEPAYLOAD6304ABCD") as mock_payload,
            patch("mecaniko.os.routes.build_pix_qr", return_value="FAKEBASE64QR==") as mock_qr,
        ):
            mock_repo_cls.return_value.find_by_id = AsyncMock(return_value=os_row)

            resp = await client.get(
                f"/api/os/{_OS_ID}/pix",
                headers={"Authorization": f"Bearer {_PILOT_KEY}"},
            )

        assert resp.status_code == 200, f"Expected 200, got {resp.status_code}: {resp.text}"
        data = resp.json()
        assert "pix_copia_cola" in data, "Response must include 'pix_copia_cola'"
        assert "qr_image_base64" in data, "Response must include 'qr_image_base64'"
        assert "valor" in data, "Response must include 'valor'"
        assert "os_numero" in data, "Response must include 'os_numero'"

    @pytest.mark.fast
    async def test_get_pix_valor_matches_os_total(self, client):
        """The 'valor' in PixResponse must match the OS total."""
        os_row = _os_row(status="concluida", total=Decimal("125.50"))

        with (
            patch("mecaniko.os.routes.OSRepository") as mock_repo_cls,
            patch("mecaniko.os.routes.build_pix_payload", return_value="000201FAKEPAYLOAD6304ABCD"),
            patch("mecaniko.os.routes.build_pix_qr", return_value="FAKEBASE64QR=="),
        ):
            mock_repo_cls.return_value.find_by_id = AsyncMock(return_value=os_row)

            resp = await client.get(
                f"/api/os/{_OS_ID}/pix",
                headers={"Authorization": f"Bearer {_PILOT_KEY}"},
            )

        assert resp.status_code == 200
        data = resp.json()
        assert Decimal(str(data["valor"])) == Decimal("125.50"), (
            f"Expected valor=125.50, got: {data['valor']}"
        )

    @pytest.mark.fast
    async def test_get_pix_os_numero_matches(self, client):
        """The 'os_numero' in PixResponse must match the OS numero field."""
        os_row = _os_row(status="concluida", numero="OS-0042")

        with (
            patch("mecaniko.os.routes.OSRepository") as mock_repo_cls,
            patch("mecaniko.os.routes.build_pix_payload", return_value="000201FAKEPAYLOAD6304ABCD"),
            patch("mecaniko.os.routes.build_pix_qr", return_value="FAKEBASE64QR=="),
        ):
            mock_repo_cls.return_value.find_by_id = AsyncMock(return_value=os_row)

            resp = await client.get(
                f"/api/os/{_OS_ID}/pix",
                headers={"Authorization": f"Bearer {_PILOT_KEY}"},
            )

        assert resp.status_code == 200
        data = resp.json()
        assert data["os_numero"] == "OS-0042"

    @pytest.mark.fast
    async def test_get_pix_response_contains_pix_key(self, client):
        """'pix_copia_cola' must contain the configured pix_key (FR-01 AC)."""
        os_row = _os_row(status="concluida")

        # The route must pass pix_key to build_pix_payload; we capture it here
        with (
            patch("mecaniko.os.routes.OSRepository") as mock_repo_cls,
            patch("mecaniko.os.routes.build_pix_payload") as mock_payload,
            patch("mecaniko.os.routes.build_pix_qr", return_value="FAKEBASE64QR=="),
        ):
            # Return a fake payload that embeds the pix_key
            mock_payload.return_value = f"000201...{_PIX_KEY}...6304ABCD"
            mock_repo_cls.return_value.find_by_id = AsyncMock(return_value=os_row)

            resp = await client.get(
                f"/api/os/{_OS_ID}/pix",
                headers={"Authorization": f"Bearer {_PILOT_KEY}"},
            )

        assert resp.status_code == 200
        data = resp.json()
        assert _PIX_KEY in data["pix_copia_cola"], (
            f"Expected pix_key '{_PIX_KEY}' to appear in pix_copia_cola"
        )
        # Also verify build_pix_payload was called with the correct pix_key
        call_kwargs = mock_payload.call_args.kwargs
        assert call_kwargs.get("pix_key") == _PIX_KEY, (
            f"Expected build_pix_payload called with pix_key='{_PIX_KEY}', "
            f"got: {call_kwargs}"
        )


# ---------------------------------------------------------------------------
# TestGetPixErrors — 404 and 422 cases
# ---------------------------------------------------------------------------


class TestGetPixErrors:
    """FR-01: Error cases for GET /api/os/{id}/pix."""

    @pytest.mark.fast
    async def test_get_pix_os_not_found(self, client):
        """GET /api/os/{id}/pix for an OS from a different oficina must return 404."""
        os_row = _os_row(status="concluida", oficina_id=_WRONG_OFICINA_ID)

        with patch("mecaniko.os.routes.OSRepository") as mock_repo_cls:
            mock_repo_cls.return_value.find_by_id = AsyncMock(return_value=os_row)

            resp = await client.get(
                f"/api/os/{_OS_ID}/pix",
                headers={"Authorization": f"Bearer {_PILOT_KEY}"},
            )

        assert resp.status_code == 404, (
            f"Expected 404 for wrong oficina, got {resp.status_code}"
        )

    @pytest.mark.fast
    async def test_get_pix_none_os_returns_404(self, client):
        """GET /api/os/{id}/pix when find_by_id returns None must return 404."""
        with patch("mecaniko.os.routes.OSRepository") as mock_repo_cls:
            mock_repo_cls.return_value.find_by_id = AsyncMock(return_value=None)

            resp = await client.get(
                f"/api/os/{uuid4()}/pix",
                headers={"Authorization": f"Bearer {_PILOT_KEY}"},
            )

        assert resp.status_code == 404

    @pytest.mark.fast
    async def test_get_pix_wrong_status_rascunho(self, client):
        """GET /api/os/{id}/pix for OS in 'rascunho' must return 422 (FR-07)."""
        os_row = _os_row(status="rascunho")

        with patch("mecaniko.os.routes.OSRepository") as mock_repo_cls:
            mock_repo_cls.return_value.find_by_id = AsyncMock(return_value=os_row)

            resp = await client.get(
                f"/api/os/{_OS_ID}/pix",
                headers={"Authorization": f"Bearer {_PILOT_KEY}"},
            )

        assert resp.status_code == 422, (
            f"Expected 422 for rascunho status, got {resp.status_code}"
        )

    @pytest.mark.fast
    async def test_get_pix_wrong_status_pago(self, client):
        """GET /api/os/{id}/pix for OS in 'pago' must return 422."""
        os_row = _os_row(status="pago")

        with patch("mecaniko.os.routes.OSRepository") as mock_repo_cls:
            mock_repo_cls.return_value.find_by_id = AsyncMock(return_value=os_row)

            resp = await client.get(
                f"/api/os/{_OS_ID}/pix",
                headers={"Authorization": f"Bearer {_PILOT_KEY}"},
            )

        assert resp.status_code == 422, (
            f"Expected 422 for pago status, got {resp.status_code}"
        )

    @pytest.mark.fast
    async def test_get_pix_wrong_status_em_andamento(self, client):
        """GET /api/os/{id}/pix for OS in 'em_andamento' must return 422."""
        os_row = _os_row(status="em_andamento")

        with patch("mecaniko.os.routes.OSRepository") as mock_repo_cls:
            mock_repo_cls.return_value.find_by_id = AsyncMock(return_value=os_row)

            resp = await client.get(
                f"/api/os/{_OS_ID}/pix",
                headers={"Authorization": f"Bearer {_PILOT_KEY}"},
            )

        assert resp.status_code == 422, (
            f"Expected 422 for em_andamento status, got {resp.status_code}"
        )


# ---------------------------------------------------------------------------
# TestPixResponseModel — PixResponse shape in os/models.py
# ---------------------------------------------------------------------------


class TestPixResponseModel:
    """Verify that PixResponse is importable and has the correct fields (FR-01)."""

    @pytest.mark.fast
    def test_pix_response_importable(self):
        """PixResponse must be importable from mecaniko.os.models."""
        from mecaniko.os.models import PixResponse  # type: ignore[attr-defined]
        assert PixResponse is not None

    @pytest.mark.fast
    def test_pix_response_has_required_fields(self):
        """PixResponse must have pix_copia_cola, qr_image_base64, valor, os_numero."""
        from mecaniko.os.models import PixResponse  # type: ignore[attr-defined]

        fields = PixResponse.model_fields
        assert "pix_copia_cola" in fields
        assert "qr_image_base64" in fields
        assert "valor" in fields
        assert "os_numero" in fields

    @pytest.mark.fast
    def test_pix_response_instantiation(self):
        """PixResponse must be constructible with valid field values."""
        from mecaniko.os.models import PixResponse  # type: ignore[attr-defined]

        resp = PixResponse(
            pix_copia_cola="000201FAKE6304ABCD",
            qr_image_base64="FAKEBASE64==",
            valor=Decimal("125.50"),
            os_numero="OS-0001",
        )
        assert resp.os_numero == "OS-0001"
        assert resp.valor == Decimal("125.50")
