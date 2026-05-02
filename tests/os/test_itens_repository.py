"""Failing tests for OSRepository new methods: update_item, delete_item, recalculate_totals.

RED by design — these three methods do not exist on OSRepository yet.
Every test will fail with AttributeError until the implementer adds them.
"""

from decimal import Decimal
from uuid import uuid4

import pytest
from mecaniko.database import get_engine, get_session_factory, init_db
from mecaniko.os.repository import OSRepository

IN_MEMORY_URL = "sqlite+aiosqlite:///:memory:"


# ---------------------------------------------------------------------------
# Session fixture (same pattern as test_repository.py)
# ---------------------------------------------------------------------------


@pytest.fixture
async def db_session():
    """Spin up an in-memory SQLite DB, create tables, yield a session, then tear down."""
    engine = get_engine(IN_MEMORY_URL)
    await init_db(engine)
    factory = get_session_factory(engine)
    session = factory()
    try:
        yield session
    finally:
        await session.close()
        await engine.dispose()


# ---------------------------------------------------------------------------
# Helper factories
# ---------------------------------------------------------------------------


def _os_data(**overrides):
    base = {
        "oficina_id": uuid4(),
        "mecanico_id": uuid4(),
        "veiculo_id": uuid4(),
    }
    base.update(overrides)
    return base


def _item_data(**overrides):
    base = {
        "descricao": "Filtro de óleo",
        "tipo": "peca",
        "quantidade": Decimal("2.00"),
        "valor_unitario": Decimal("45.00"),
        "valor_total": Decimal("90.00"),
    }
    base.update(overrides)
    return base


# ---------------------------------------------------------------------------
# TestUpdateItem
# ---------------------------------------------------------------------------


class TestUpdateItem:
    """OSRepository.update_item — does not exist yet, all tests are RED."""

    async def test_update_item_happy_path_returns_updated_row(self, db_session):
        """update_item() with a valid item_id and matching os_id must update all fields
        and return the ItemOSTable row with new values."""
        repo = OSRepository()
        os_row = await repo.create(db_session, **_os_data())
        item = await repo.add_item(db_session, os_row.id, _item_data())

        updated = await repo.update_item(
            db_session,
            item.id,
            os_row.id,
            descricao="Filtro de ar",
            tipo="peca",
            quantidade=Decimal("3.00"),
            valor_unitario=Decimal("50.00"),
            valor_total=Decimal("150.00"),
        )

        assert updated is not None
        assert updated.descricao == "Filtro de ar"
        assert updated.quantidade == Decimal("3.00")
        assert updated.valor_unitario == Decimal("50.00")
        assert updated.valor_total == Decimal("150.00")

    async def test_update_item_wrong_os_id_returns_none(self, db_session):
        """update_item() with a wrong os_id (item exists but belongs to a different OS)
        must return None without modifying the item."""
        repo = OSRepository()
        os_row = await repo.create(db_session, **_os_data())
        other_os_row = await repo.create(db_session, **_os_data())
        item = await repo.add_item(db_session, os_row.id, _item_data())

        result = await repo.update_item(
            db_session,
            item.id,
            other_os_row.id,  # wrong OS
            descricao="Não deve atualizar",
            tipo="peca",
            quantidade=Decimal("1.00"),
            valor_unitario=Decimal("10.00"),
            valor_total=Decimal("10.00"),
        )

        assert result is None

    async def test_update_item_nonexistent_item_returns_none(self, db_session):
        """update_item() with an item_id that does not exist must return None."""
        repo = OSRepository()
        os_row = await repo.create(db_session, **_os_data())

        result = await repo.update_item(
            db_session,
            uuid4(),  # nonexistent item
            os_row.id,
            descricao="Inexistente",
            tipo="peca",
            quantidade=Decimal("1.00"),
            valor_unitario=Decimal("10.00"),
            valor_total=Decimal("10.00"),
        )

        assert result is None

    async def test_update_item_tipo_mao_obra(self, db_session):
        """update_item() must accept tipo='mao_obra' and persist it correctly."""
        repo = OSRepository()
        os_row = await repo.create(db_session, **_os_data())
        item = await repo.add_item(
            db_session,
            os_row.id,
            _item_data(tipo="mao_obra", descricao="Diagnóstico inicial"),
        )

        updated = await repo.update_item(
            db_session,
            item.id,
            os_row.id,
            descricao="Diagnóstico completo",
            tipo="mao_obra",
            quantidade=Decimal("2.00"),
            valor_unitario=Decimal("120.00"),
            valor_total=Decimal("240.00"),
        )

        assert updated is not None
        assert updated.tipo == "mao_obra"
        assert updated.descricao == "Diagnóstico completo"


# ---------------------------------------------------------------------------
# TestDeleteItem
# ---------------------------------------------------------------------------


class TestDeleteItem:
    """OSRepository.delete_item — does not exist yet, all tests are RED."""

    async def test_delete_item_happy_path_returns_true(self, db_session):
        """delete_item() with a valid item_id and matching os_id must remove the row
        and return True."""
        repo = OSRepository()
        os_row = await repo.create(db_session, **_os_data())
        item = await repo.add_item(db_session, os_row.id, _item_data())

        result = await repo.delete_item(db_session, item.id, os_row.id)

        assert result is True

    async def test_delete_item_actually_removes_row(self, db_session):
        """After delete_item(), find_by_id() must return the OS with an empty itens list."""
        repo = OSRepository()
        os_row = await repo.create(db_session, **_os_data())
        item = await repo.add_item(db_session, os_row.id, _item_data())

        await repo.delete_item(db_session, item.id, os_row.id)

        refreshed = await repo.find_by_id(db_session, os_row.id)
        assert refreshed is not None
        assert len(refreshed.itens) == 0

    async def test_delete_item_wrong_os_id_returns_false(self, db_session):
        """delete_item() with a wrong os_id must return False and leave the item intact."""
        repo = OSRepository()
        os_row = await repo.create(db_session, **_os_data())
        other_os_row = await repo.create(db_session, **_os_data())
        item = await repo.add_item(db_session, os_row.id, _item_data())

        result = await repo.delete_item(db_session, item.id, other_os_row.id)

        assert result is False
        # item must still exist
        refreshed = await repo.find_by_id(db_session, os_row.id)
        assert len(refreshed.itens) == 1

    async def test_delete_item_nonexistent_item_returns_false(self, db_session):
        """delete_item() with an item_id that does not exist must return False."""
        repo = OSRepository()
        os_row = await repo.create(db_session, **_os_data())

        result = await repo.delete_item(db_session, uuid4(), os_row.id)

        assert result is False


# ---------------------------------------------------------------------------
# TestRecalculateTotals
# ---------------------------------------------------------------------------


class TestRecalculateTotals:
    """OSRepository.recalculate_totals — does not exist yet, all tests are RED."""

    async def test_recalculate_totals_mixed_items(self, db_session):
        """recalculate_totals() with one peca and one mao_obra item must set
        total_pecas, total_mao_obra, and total correctly."""
        repo = OSRepository()
        os_row = await repo.create(db_session, **_os_data())

        await repo.add_item(
            db_session,
            os_row.id,
            {
                "descricao": "Filtro de óleo",
                "tipo": "peca",
                "quantidade": Decimal("2.00"),
                "valor_unitario": Decimal("45.00"),
                "valor_total": Decimal("90.00"),
            },
        )
        await repo.add_item(
            db_session,
            os_row.id,
            {
                "descricao": "Mão de obra troca filtro",
                "tipo": "mao_obra",
                "quantidade": Decimal("1.00"),
                "valor_unitario": Decimal("80.00"),
                "valor_total": Decimal("80.00"),
            },
        )

        updated_os = await repo.recalculate_totals(db_session, os_row.id)

        assert updated_os.total_pecas == Decimal("90.00")
        assert updated_os.total_mao_obra == Decimal("80.00")
        assert updated_os.total == Decimal("170.00")

    async def test_recalculate_totals_only_pecas(self, db_session):
        """recalculate_totals() with only peca items must leave total_mao_obra as 0.00."""
        repo = OSRepository()
        os_row = await repo.create(db_session, **_os_data())

        await repo.add_item(
            db_session,
            os_row.id,
            {
                "descricao": "Pastilha de freio",
                "tipo": "peca",
                "quantidade": Decimal("4.00"),
                "valor_unitario": Decimal("37.50"),
                "valor_total": Decimal("150.00"),
            },
        )

        updated_os = await repo.recalculate_totals(db_session, os_row.id)

        assert updated_os.total_pecas == Decimal("150.00")
        assert updated_os.total_mao_obra == Decimal("0.00")
        assert updated_os.total == Decimal("150.00")

    async def test_recalculate_totals_empty_items(self, db_session):
        """recalculate_totals() with no items must set all totals to 0.00."""
        repo = OSRepository()
        os_row = await repo.create(db_session, **_os_data())

        # Seed non-zero totals first to confirm they get wiped
        await repo.update_totals(
            db_session,
            os_row.id,
            mao_obra=Decimal("500.00"),
            pecas=Decimal("500.00"),
            total=Decimal("1000.00"),
        )

        updated_os = await repo.recalculate_totals(db_session, os_row.id)

        assert updated_os.total_pecas == Decimal("0.00")
        assert updated_os.total_mao_obra == Decimal("0.00")
        assert updated_os.total == Decimal("0.00")

    async def test_recalculate_totals_multiple_pecas(self, db_session):
        """recalculate_totals() sums all peca items correctly when there are more than one."""
        repo = OSRepository()
        os_row = await repo.create(db_session, **_os_data())

        await repo.add_item(
            db_session,
            os_row.id,
            {
                "descricao": "Filtro de óleo",
                "tipo": "peca",
                "quantidade": Decimal("1.00"),
                "valor_unitario": Decimal("40.00"),
                "valor_total": Decimal("40.00"),
            },
        )
        await repo.add_item(
            db_session,
            os_row.id,
            {
                "descricao": "Vela de ignição",
                "tipo": "peca",
                "quantidade": Decimal("4.00"),
                "valor_unitario": Decimal("25.00"),
                "valor_total": Decimal("100.00"),
            },
        )

        updated_os = await repo.recalculate_totals(db_session, os_row.id)

        assert updated_os.total_pecas == Decimal("140.00")
        assert updated_os.total_mao_obra == Decimal("0.00")
        assert updated_os.total == Decimal("140.00")

    async def test_recalculate_totals_returns_os_table(self, db_session):
        """recalculate_totals() must return an OSTable instance (not None)."""
        repo = OSRepository()
        os_row = await repo.create(db_session, **_os_data())

        result = await repo.recalculate_totals(db_session, os_row.id)

        assert result is not None
        assert result.id == os_row.id
