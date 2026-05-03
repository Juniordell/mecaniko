"""Failing tests for POST/PUT/DELETE /api/os/{os_id}/itens routes (Module 3).

RED by design — the routes and AdicionarItemRequest do not exist yet.
All tests will fail with ImportError or 404/405 until the implementer adds
the routes to src/mecaniko/os/routes.py and the model to src/mecaniko/os/models.py.
"""

from decimal import Decimal
from unittest.mock import AsyncMock, MagicMock, patch
from uuid import UUID, uuid4

import pytest
from httpx import ASGITransport, AsyncClient
from mecaniko.api.main import app
from mecaniko.auth import Oficina, get_current_oficina
from mecaniko.os.models import AdicionarItemRequest  # will fail until models.py is updated
from mecaniko.os.routes import get_session

# ---------------------------------------------------------------------------
# Constants
# ---------------------------------------------------------------------------

_OFICINA_ID = UUID("00000000-0000-0000-0000-000000000001")
_OS_ID = uuid4()
_ITEM_ID = uuid4()
_PILOT_KEY = "pilot-secret-key"

# ---------------------------------------------------------------------------
# Fixtures
# ---------------------------------------------------------------------------


@pytest.fixture
def mock_session():
    return AsyncMock()


@pytest.fixture
def mock_oficina():
    return Oficina(id=_OFICINA_ID)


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


def _os_row(*, status: str = "rascunho", oficina_id: UUID | None = None) -> MagicMock:
    row = MagicMock()
    row.id = _OS_ID
    row.numero = "OS-0001"
    row.status = status
    row.oficina_id = oficina_id or _OFICINA_ID
    row.total_pecas = Decimal("0.00")
    row.total_mao_obra = Decimal("0.00")
    row.total = Decimal("0.00")
    return row


def _item_row(
    *,
    tipo: str = "peca",
    descricao: str = "Filtro de óleo",
    quantidade: Decimal = Decimal("2.00"),
    valor_unitario: Decimal = Decimal("45.00"),
    valor_total: Decimal = Decimal("90.00"),
) -> MagicMock:
    row = MagicMock()
    row.id = _ITEM_ID
    row.os_id = _OS_ID
    row.descricao = descricao
    row.tipo = tipo
    row.quantidade = quantidade
    row.valor_unitario = valor_unitario
    row.valor_total = valor_total
    row.aprovado = None
    return row


# ---------------------------------------------------------------------------
# TestPostItem — POST /api/os/{os_id}/itens
# ---------------------------------------------------------------------------


class TestPostItem:
    """FR-01: POST /api/os/{os_id}/itens adds a line item."""

    @pytest.mark.fast
    async def test_post_peca_returns_201_with_computed_valor_total(self, client):
        """POST with tipo=peca and quantidade=2, valor_unitario=45 must return 201
        with valor_total=90.00 computed server-side."""
        os_row = _os_row(status="rascunho")
        item = _item_row(
            tipo="peca",
            quantidade=Decimal("2.00"),
            valor_unitario=Decimal("45.00"),
            valor_total=Decimal("90.00"),
        )
        updated_os = _os_row(status="rascunho")
        updated_os.total_pecas = Decimal("90.00")
        updated_os.total = Decimal("90.00")

        with (
            patch("mecaniko.os.routes.OSRepository") as mock_repo_cls,
        ):
            mock_repo_cls.return_value.find_by_id = AsyncMock(return_value=os_row)
            mock_repo_cls.return_value.add_item = AsyncMock(return_value=item)
            mock_repo_cls.return_value.recalculate_totals = AsyncMock(return_value=updated_os)

            resp = await client.post(
                f"/api/os/{_OS_ID}/itens",
                json={
                    "descricao": "Filtro de óleo",
                    "tipo": "peca",
                    "quantidade": "2.00",
                    "valor_unitario": "45.00",
                },
                headers={"Authorization": f"Bearer {_PILOT_KEY}"},
            )

        assert resp.status_code == 201
        data = resp.json()
        assert Decimal(str(data["valor_total"])) == Decimal("90.00")

    @pytest.mark.fast
    async def test_post_mao_obra_returns_201(self, client):
        """POST with tipo=mao_obra must return 201 with the created item."""
        os_row = _os_row(status="aprovada")
        item = _item_row(
            tipo="mao_obra",
            descricao="Troca de óleo",
            quantidade=Decimal("1.00"),
            valor_unitario=Decimal("120.00"),
            valor_total=Decimal("120.00"),
        )
        updated_os = _os_row(status="aprovada")
        updated_os.total_mao_obra = Decimal("120.00")
        updated_os.total = Decimal("120.00")

        with patch("mecaniko.os.routes.OSRepository") as mock_repo_cls:
            mock_repo_cls.return_value.find_by_id = AsyncMock(return_value=os_row)
            mock_repo_cls.return_value.add_item = AsyncMock(return_value=item)
            mock_repo_cls.return_value.recalculate_totals = AsyncMock(return_value=updated_os)

            resp = await client.post(
                f"/api/os/{_OS_ID}/itens",
                json={
                    "descricao": "Troca de óleo",
                    "tipo": "mao_obra",
                    "quantidade": "1.00",
                    "valor_unitario": "120.00",
                },
                headers={"Authorization": f"Bearer {_PILOT_KEY}"},
            )

        assert resp.status_code == 201
        data = resp.json()
        assert data["tipo"] == "mao_obra"

    @pytest.mark.fast
    async def test_post_locked_os_status_returns_409(self, client):
        """POST with an OS in 'pago' status must return 409."""
        os_row = _os_row(status="pago")

        with patch("mecaniko.os.routes.OSRepository") as mock_repo_cls:
            mock_repo_cls.return_value.find_by_id = AsyncMock(return_value=os_row)

            resp = await client.post(
                f"/api/os/{_OS_ID}/itens",
                json={
                    "descricao": "Qualquer peça",
                    "tipo": "peca",
                    "quantidade": "1.00",
                    "valor_unitario": "50.00",
                },
                headers={"Authorization": f"Bearer {_PILOT_KEY}"},
            )

        assert resp.status_code == 409

    @pytest.mark.fast
    async def test_post_os_from_different_oficina_returns_404(self, client):
        """POST to an OS that belongs to a different oficina must return 404."""
        different_oficina_id = uuid4()
        os_row = _os_row(status="rascunho", oficina_id=different_oficina_id)

        with patch("mecaniko.os.routes.OSRepository") as mock_repo_cls:
            mock_repo_cls.return_value.find_by_id = AsyncMock(return_value=os_row)

            resp = await client.post(
                f"/api/os/{_OS_ID}/itens",
                json={
                    "descricao": "Peça qualquer",
                    "tipo": "peca",
                    "quantidade": "1.00",
                    "valor_unitario": "30.00",
                },
                headers={"Authorization": f"Bearer {_PILOT_KEY}"},
            )

        assert resp.status_code == 404

    @pytest.mark.fast
    async def test_post_os_not_found_returns_404(self, client):
        """POST to a nonexistent OS must return 404."""
        with patch("mecaniko.os.routes.OSRepository") as mock_repo_cls:
            mock_repo_cls.return_value.find_by_id = AsyncMock(return_value=None)

            resp = await client.post(
                f"/api/os/{uuid4()}/itens",
                json={
                    "descricao": "Peça qualquer",
                    "tipo": "peca",
                    "quantidade": "1.00",
                    "valor_unitario": "30.00",
                },
                headers={"Authorization": f"Bearer {_PILOT_KEY}"},
            )

        assert resp.status_code == 404

    @pytest.mark.fast
    async def test_post_valor_total_not_accepted_from_client(self, client):
        """POST body must NOT accept valor_total from the client — it is server-computed.
        Even if valor_total is sent, the server must use quantidade × valor_unitario."""
        os_row = _os_row(status="rascunho")
        # The server should compute: 3 × 10 = 30, not the client-provided 999
        item = _item_row(
            tipo="peca",
            quantidade=Decimal("3.00"),
            valor_unitario=Decimal("10.00"),
            valor_total=Decimal("30.00"),
        )
        updated_os = _os_row(status="rascunho")
        updated_os.total_pecas = Decimal("30.00")
        updated_os.total = Decimal("30.00")

        with patch("mecaniko.os.routes.OSRepository") as mock_repo_cls:
            mock_repo_cls.return_value.find_by_id = AsyncMock(return_value=os_row)
            mock_repo_cls.return_value.add_item = AsyncMock(return_value=item)
            mock_repo_cls.return_value.recalculate_totals = AsyncMock(return_value=updated_os)

            resp = await client.post(
                f"/api/os/{_OS_ID}/itens",
                json={
                    "descricao": "Vela de ignição",
                    "tipo": "peca",
                    "quantidade": "3.00",
                    "valor_unitario": "10.00",
                    "valor_total": "999.00",  # client trying to inject valor_total
                },
                headers={"Authorization": f"Bearer {_PILOT_KEY}"},
            )

        assert resp.status_code == 201
        # add_item must have been called with valor_total=30.00 (3 × 10), not 999
        call_kwargs = mock_repo_cls.return_value.add_item.call_args
        passed_item_data = (
            call_kwargs.args[2]
            if len(call_kwargs.args) >= 3
            else call_kwargs.kwargs.get("item_data", {})
        )
        assert Decimal(str(passed_item_data.get("valor_total", "0"))) == Decimal("30.00")

    @pytest.mark.fast
    async def test_post_updates_os_total_pecas(self, client):
        """After POST with tipo=peca, OS total_pecas must reflect the new item."""
        os_row = _os_row(status="rascunho")
        item = _item_row(tipo="peca", valor_total=Decimal("90.00"))
        updated_os = _os_row(status="rascunho")
        updated_os.total_pecas = Decimal("90.00")
        updated_os.total_mao_obra = Decimal("0.00")
        updated_os.total = Decimal("90.00")

        with patch("mecaniko.os.routes.OSRepository") as mock_repo_cls:
            mock_repo_cls.return_value.find_by_id = AsyncMock(return_value=os_row)
            mock_repo_cls.return_value.add_item = AsyncMock(return_value=item)
            mock_repo_cls.return_value.recalculate_totals = AsyncMock(return_value=updated_os)

            resp = await client.post(
                f"/api/os/{_OS_ID}/itens",
                json={
                    "descricao": "Filtro de óleo",
                    "tipo": "peca",
                    "quantidade": "2.00",
                    "valor_unitario": "45.00",
                },
                headers={"Authorization": f"Bearer {_PILOT_KEY}"},
            )

        assert resp.status_code == 201
        # recalculate_totals must have been called
        mock_repo_cls.return_value.recalculate_totals.assert_awaited_once()

    @pytest.mark.fast
    async def test_post_cancelled_os_returns_409(self, client):
        """POST with an OS in 'cancelada' status must also return 409 (locked)."""
        os_row = _os_row(status="cancelada")

        with patch("mecaniko.os.routes.OSRepository") as mock_repo_cls:
            mock_repo_cls.return_value.find_by_id = AsyncMock(return_value=os_row)

            resp = await client.post(
                f"/api/os/{_OS_ID}/itens",
                json={
                    "descricao": "Peça X",
                    "tipo": "peca",
                    "quantidade": "1.00",
                    "valor_unitario": "50.00",
                },
                headers={"Authorization": f"Bearer {_PILOT_KEY}"},
            )

        assert resp.status_code == 409


# ---------------------------------------------------------------------------
# TestPutItem — PUT /api/os/{os_id}/itens/{item_id}
# ---------------------------------------------------------------------------


class TestPutItem:
    """FR-02: PUT /api/os/{os_id}/itens/{item_id} updates a line item."""

    @pytest.mark.fast
    async def test_put_returns_200_with_updated_fields(self, client):
        """PUT with valid body must return 200 with updated descricao and recomputed valor_total."""
        os_row = _os_row(status="em_andamento")
        updated_item = _item_row(
            descricao="Filtro de ar premium",
            quantidade=Decimal("3.00"),
            valor_unitario=Decimal("50.00"),
            valor_total=Decimal("150.00"),
        )
        updated_os = _os_row(status="em_andamento")
        updated_os.total_pecas = Decimal("150.00")
        updated_os.total = Decimal("150.00")

        with patch("mecaniko.os.routes.OSRepository") as mock_repo_cls:
            mock_repo_cls.return_value.find_by_id = AsyncMock(return_value=os_row)
            mock_repo_cls.return_value.update_item = AsyncMock(return_value=updated_item)
            mock_repo_cls.return_value.recalculate_totals = AsyncMock(return_value=updated_os)

            resp = await client.put(
                f"/api/os/{_OS_ID}/itens/{_ITEM_ID}",
                json={
                    "descricao": "Filtro de ar premium",
                    "tipo": "peca",
                    "quantidade": "3.00",
                    "valor_unitario": "50.00",
                },
                headers={"Authorization": f"Bearer {_PILOT_KEY}"},
            )

        assert resp.status_code == 200
        data = resp.json()
        assert data["descricao"] == "Filtro de ar premium"
        assert Decimal(str(data["valor_total"])) == Decimal("150.00")

    @pytest.mark.fast
    async def test_put_recomputes_valor_total(self, client):
        """PUT must compute valor_total = quantidade × valor_unitario server-side."""
        os_row = _os_row(status="rascunho")
        # Server computed: 3 × 50 = 150
        updated_item = _item_row(
            quantidade=Decimal("3.00"),
            valor_unitario=Decimal("50.00"),
            valor_total=Decimal("150.00"),
        )
        updated_os = _os_row(status="rascunho")

        with patch("mecaniko.os.routes.OSRepository") as mock_repo_cls:
            mock_repo_cls.return_value.find_by_id = AsyncMock(return_value=os_row)
            mock_repo_cls.return_value.update_item = AsyncMock(return_value=updated_item)
            mock_repo_cls.return_value.recalculate_totals = AsyncMock(return_value=updated_os)

            resp = await client.put(
                f"/api/os/{_OS_ID}/itens/{_ITEM_ID}",
                json={
                    "descricao": "Filtro de óleo",
                    "tipo": "peca",
                    "quantidade": "3.00",
                    "valor_unitario": "50.00",
                },
                headers={"Authorization": f"Bearer {_PILOT_KEY}"},
            )

        assert resp.status_code == 200
        # update_item must have been called with valor_total=150.00
        call_kwargs = mock_repo_cls.return_value.update_item.call_args
        passed_valor_total = call_kwargs.kwargs.get("valor_total")
        assert passed_valor_total == Decimal("150.00")

    @pytest.mark.fast
    async def test_put_wrong_item_id_returns_404(self, client):
        """PUT with an item_id that does not exist on that OS must return 404."""
        os_row = _os_row(status="rascunho")

        with patch("mecaniko.os.routes.OSRepository") as mock_repo_cls:
            mock_repo_cls.return_value.find_by_id = AsyncMock(return_value=os_row)
            mock_repo_cls.return_value.update_item = AsyncMock(return_value=None)  # not found

            resp = await client.put(
                f"/api/os/{_OS_ID}/itens/{uuid4()}",
                json={
                    "descricao": "Inexistente",
                    "tipo": "peca",
                    "quantidade": "1.00",
                    "valor_unitario": "10.00",
                },
                headers={"Authorization": f"Bearer {_PILOT_KEY}"},
            )

        assert resp.status_code == 404

    @pytest.mark.fast
    async def test_put_locked_os_returns_409(self, client):
        """PUT with OS in 'pago' status must return 409 before touching the item."""
        os_row = _os_row(status="pago")

        with patch("mecaniko.os.routes.OSRepository") as mock_repo_cls:
            mock_repo_cls.return_value.find_by_id = AsyncMock(return_value=os_row)

            resp = await client.put(
                f"/api/os/{_OS_ID}/itens/{_ITEM_ID}",
                json={
                    "descricao": "Qualquer",
                    "tipo": "peca",
                    "quantidade": "1.00",
                    "valor_unitario": "10.00",
                },
                headers={"Authorization": f"Bearer {_PILOT_KEY}"},
            )

        assert resp.status_code == 409

    @pytest.mark.fast
    async def test_put_calls_recalculate_totals(self, client):
        """PUT must trigger recalculate_totals after updating the item."""
        os_row = _os_row(status="aprovada")
        updated_item = _item_row(valor_total=Decimal("240.00"))
        updated_os = _os_row(status="aprovada")

        with patch("mecaniko.os.routes.OSRepository") as mock_repo_cls:
            mock_repo_cls.return_value.find_by_id = AsyncMock(return_value=os_row)
            mock_repo_cls.return_value.update_item = AsyncMock(return_value=updated_item)
            mock_repo_cls.return_value.recalculate_totals = AsyncMock(return_value=updated_os)

            await client.put(
                f"/api/os/{_OS_ID}/itens/{_ITEM_ID}",
                json={
                    "descricao": "Diagnóstico",
                    "tipo": "mao_obra",
                    "quantidade": "2.00",
                    "valor_unitario": "120.00",
                },
                headers={"Authorization": f"Bearer {_PILOT_KEY}"},
            )

        mock_repo_cls.return_value.recalculate_totals.assert_awaited_once()


# ---------------------------------------------------------------------------
# TestDeleteItem — DELETE /api/os/{os_id}/itens/{item_id}
# ---------------------------------------------------------------------------


class TestDeleteItem:
    """FR-03: DELETE /api/os/{os_id}/itens/{item_id} removes a line item."""

    @pytest.mark.fast
    async def test_delete_returns_204(self, client):
        """DELETE with a valid item_id must return 204 No Content."""
        os_row = _os_row(status="rascunho")
        updated_os = _os_row(status="rascunho")

        with patch("mecaniko.os.routes.OSRepository") as mock_repo_cls:
            mock_repo_cls.return_value.find_by_id = AsyncMock(return_value=os_row)
            mock_repo_cls.return_value.delete_item = AsyncMock(return_value=True)
            mock_repo_cls.return_value.recalculate_totals = AsyncMock(return_value=updated_os)

            resp = await client.delete(
                f"/api/os/{_OS_ID}/itens/{_ITEM_ID}",
                headers={"Authorization": f"Bearer {_PILOT_KEY}"},
            )

        assert resp.status_code == 204

    @pytest.mark.fast
    async def test_delete_wrong_item_id_returns_404(self, client):
        """DELETE with an item_id that does not exist on that OS must return 404."""
        os_row = _os_row(status="rascunho")

        with patch("mecaniko.os.routes.OSRepository") as mock_repo_cls:
            mock_repo_cls.return_value.find_by_id = AsyncMock(return_value=os_row)
            mock_repo_cls.return_value.delete_item = AsyncMock(return_value=False)  # not found

            resp = await client.delete(
                f"/api/os/{_OS_ID}/itens/{uuid4()}",
                headers={"Authorization": f"Bearer {_PILOT_KEY}"},
            )

        assert resp.status_code == 404

    @pytest.mark.fast
    async def test_delete_locked_os_returns_409(self, client):
        """DELETE with OS in 'pago' status must return 409."""
        os_row = _os_row(status="pago")

        with patch("mecaniko.os.routes.OSRepository") as mock_repo_cls:
            mock_repo_cls.return_value.find_by_id = AsyncMock(return_value=os_row)

            resp = await client.delete(
                f"/api/os/{_OS_ID}/itens/{_ITEM_ID}",
                headers={"Authorization": f"Bearer {_PILOT_KEY}"},
            )

        assert resp.status_code == 409

    @pytest.mark.fast
    async def test_delete_calls_recalculate_totals(self, client):
        """DELETE must trigger recalculate_totals after removing the item."""
        os_row = _os_row(status="em_andamento")
        updated_os = _os_row(status="em_andamento")
        updated_os.total_pecas = Decimal("0.00")
        updated_os.total = Decimal("0.00")

        with patch("mecaniko.os.routes.OSRepository") as mock_repo_cls:
            mock_repo_cls.return_value.find_by_id = AsyncMock(return_value=os_row)
            mock_repo_cls.return_value.delete_item = AsyncMock(return_value=True)
            mock_repo_cls.return_value.recalculate_totals = AsyncMock(return_value=updated_os)

            resp = await client.delete(
                f"/api/os/{_OS_ID}/itens/{_ITEM_ID}",
                headers={"Authorization": f"Bearer {_PILOT_KEY}"},
            )

        assert resp.status_code == 204
        mock_repo_cls.return_value.recalculate_totals.assert_awaited_once()

    @pytest.mark.fast
    async def test_delete_concluida_os_returns_409(self, client):
        """DELETE with OS in 'concluida' status must return 409 (not editable)."""
        os_row = _os_row(status="concluida")

        with patch("mecaniko.os.routes.OSRepository") as mock_repo_cls:
            mock_repo_cls.return_value.find_by_id = AsyncMock(return_value=os_row)

            resp = await client.delete(
                f"/api/os/{_OS_ID}/itens/{_ITEM_ID}",
                headers={"Authorization": f"Bearer {_PILOT_KEY}"},
            )

        assert resp.status_code == 409


# ---------------------------------------------------------------------------
# TestAdicionarItemRequestModel
# ---------------------------------------------------------------------------


class TestAdicionarItemRequestModel:
    """Validates that AdicionarItemRequest has the right shape (no valor_total)."""

    def test_model_has_no_valor_total_field(self):
        """AdicionarItemRequest must NOT have a valor_total field — it is server-computed."""
        fields = AdicionarItemRequest.model_fields
        assert "valor_total" not in fields

    def test_model_requires_descricao_min_3_chars(self):
        """AdicionarItemRequest must reject descricao shorter than 3 characters."""
        from pydantic import ValidationError

        with pytest.raises(ValidationError):
            AdicionarItemRequest(
                descricao="AB",
                tipo="peca",
                quantidade=Decimal("1.00"),
                valor_unitario=Decimal("10.00"),
            )

    def test_model_requires_quantidade_gt_zero(self):
        """AdicionarItemRequest must reject quantidade <= 0."""
        from pydantic import ValidationError

        with pytest.raises(ValidationError):
            AdicionarItemRequest(
                descricao="Filtro de óleo",
                tipo="peca",
                quantidade=Decimal("0.00"),
                valor_unitario=Decimal("10.00"),
            )

    def test_model_rejects_invalid_tipo(self):
        """AdicionarItemRequest must reject tipo values other than 'mao_obra' or 'peca'."""
        from pydantic import ValidationError

        with pytest.raises(ValidationError):
            AdicionarItemRequest(
                descricao="Filtro de óleo",
                tipo="servico",  # invalid
                quantidade=Decimal("1.00"),
                valor_unitario=Decimal("10.00"),
            )

    def test_model_accepts_zero_valor_unitario(self):
        """AdicionarItemRequest must accept valor_unitario=0.00 (free service is valid)."""
        req = AdicionarItemRequest(
            descricao="Cortesia de diagnóstico",
            tipo="mao_obra",
            quantidade=Decimal("1.00"),
            valor_unitario=Decimal("0.00"),
        )
        assert req.valor_unitario == Decimal("0.00")
