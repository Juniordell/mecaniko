"""Failing tests for src.mecaniko.clientes.repository.

These tests are RED by design.  The ORM layer (src.mecaniko.clientes.db) and
the repository module (src.mecaniko.clientes.repository) do not exist yet.
Every test will fail with ModuleNotFoundError until the implementer creates
those modules.
"""

from uuid import uuid4

import pytest
from mecaniko.clientes.repository import ClienteRepository, VeiculoRepository
from mecaniko.database import get_engine, get_session_factory, init_db

# Ensure all ORM table definitions are registered on Base.metadata before init_db
import mecaniko.clientes.db  # noqa: F401
import mecaniko.os.db  # noqa: F401

IN_MEMORY_URL = "sqlite+aiosqlite:///:memory:"


@pytest.fixture
async def db_session():
    """Spin up an in-memory SQLite DB, create all tables (clientes + OS), yield a session."""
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

def _cliente_data(**overrides):
    base = {
        "nome": "Adriano Silva",
        "telefone": "+5551988880001",
        "oficina_id": uuid4(),
    }
    base.update(overrides)
    return base


def _veiculo_data(**overrides):
    base = {
        "placa": "ABC1234",
        "marca": "Ford",
        "modelo": "Ka",
        "ano": 2019,
        "cliente_id": uuid4(),
        "oficina_id": uuid4(),
    }
    base.update(overrides)
    return base


# ---------------------------------------------------------------------------
# TestClienteRepository
# ---------------------------------------------------------------------------

class TestClienteRepository:
    """Repository CRUD for the Cliente ORM model."""

    async def test_create_cliente(self, db_session):
        """create() must persist a row and return it with a populated id."""
        repo = ClienteRepository()
        data = _cliente_data()
        row = await repo.create(db_session, **data)

        assert row.id is not None
        assert row.nome == data["nome"]
        assert row.telefone == data["telefone"]

    async def test_find_by_id(self, db_session):
        """find_by_id() must return the previously created row."""
        repo = ClienteRepository()
        data = _cliente_data()
        created = await repo.create(db_session, **data)

        found = await repo.find_by_id(db_session, created.id)
        assert found is not None
        assert found.id == created.id
        assert found.nome == data["nome"]

    async def test_find_by_id_not_found(self, db_session):
        """find_by_id() with an unknown UUID must return None."""
        repo = ClienteRepository()
        result = await repo.find_by_id(db_session, uuid4())
        assert result is None

    async def test_find_by_telefone_and_oficina(self, db_session):
        """find_by_telefone_and_oficina() must return only the matching row."""
        repo = ClienteRepository()
        oficina_a = uuid4()
        oficina_b = uuid4()

        await repo.create(db_session, **_cliente_data(oficina_id=oficina_a))
        created_b = await repo.create(
            db_session,
            nome="Carlos",
            telefone="+5551988880002",
            oficina_id=oficina_b,
        )

        found = await repo.find_by_telefone_and_oficina(
            db_session, "+5551988880002", oficina_b
        )
        assert found is not None
        assert found.id == created_b.id

        not_found = await repo.find_by_telefone_and_oficina(
            db_session, "+5551988880002", oficina_a
        )
        assert not_found is None

    async def test_find_by_telefone_not_found(self, db_session):
        """find_by_telefone_and_oficina() with an unknown phone must return None."""
        repo = ClienteRepository()
        result = await repo.find_by_telefone_and_oficina(
            db_session, "+5599999999999", uuid4()
        )
        assert result is None


# ---------------------------------------------------------------------------
# TestVeiculoRepository
# ---------------------------------------------------------------------------

class TestVeiculoRepository:
    """Repository CRUD for the Veiculo ORM model."""

    async def test_create_veiculo(self, db_session):
        """create() must persist the row and return placa normalized (uppercase, no dash)."""
        repo = VeiculoRepository()
        data = _veiculo_data(placa="abc-1234")
        row = await repo.create(db_session, **data)

        assert row.id is not None
        # Placa must be stored normalized: uppercase, no dash, no space.
        assert row.placa == "ABC1234"

    async def test_find_by_placa_and_oficina(self, db_session):
        """find_by_placa_and_oficina() must return the row for the matching oficina."""
        repo = VeiculoRepository()
        oficina_id = uuid4()
        data = _veiculo_data(placa="XYZ5678", oficina_id=oficina_id)
        created = await repo.create(db_session, **data)

        found = await repo.find_by_placa_and_oficina(db_session, "XYZ5678", oficina_id)
        assert found is not None
        assert found.id == created.id

    async def test_find_by_placa_not_found(self, db_session):
        """find_by_placa_and_oficina() with an unknown plate must return None."""
        repo = VeiculoRepository()
        result = await repo.find_by_placa_and_oficina(db_session, "ZZZ0000", uuid4())
        assert result is None


# ---------------------------------------------------------------------------
# TestClienteRepositoryStats
# ---------------------------------------------------------------------------


class TestClienteRepositoryStats:
    """Tests for new aggregate methods on ClienteRepository."""

    async def test_list_with_stats_returns_all_clients_for_oficina(self, db_session):
        """list_with_stats() must return only clients belonging to the given oficina_id."""
        from mecaniko.clientes.repository import ClienteStats

        cliente_repo = ClienteRepository()
        oficina_a = uuid4()
        oficina_b = uuid4()

        await cliente_repo.create(db_session, **_cliente_data(oficina_id=oficina_a))
        await cliente_repo.create(
            db_session,
            nome="Bruno Costa",
            telefone="+5551988880010",
            oficina_id=oficina_a,
        )
        await cliente_repo.create(
            db_session,
            nome="Fernanda Lima",
            telefone="+5551988880011",
            oficina_id=oficina_b,
        )

        result = await cliente_repo.list_with_stats(db_session, oficina_a)
        assert len(result) == 2
        for item in result:
            assert isinstance(item, ClienteStats)

    async def test_list_with_stats_computes_total_os(self, db_session):
        """list_with_stats() must count all OS rows linked to each client."""
        from datetime import datetime, timezone
        from uuid import uuid4 as _uuid4

        from mecaniko.clientes.repository import ClienteStats
        from mecaniko.os.db import OSTable
        from mecaniko.os.repository import OSRepository

        cliente_repo = ClienteRepository()
        veiculo_repo = VeiculoRepository()
        oficina_id = uuid4()

        cliente = await cliente_repo.create(db_session, **_cliente_data(oficina_id=oficina_id))
        veiculo = await veiculo_repo.create(
            db_session,
            placa="TST0001",
            marca="Fiat",
            modelo="Palio",
            ano=2015,
            cliente_id=cliente.id,
            oficina_id=oficina_id,
        )

        now = datetime.now(timezone.utc)
        for i in range(2):
            os_row = OSTable(
                id=_uuid4(),
                numero=f"OS-{9900 + i}",
                status="rascunho",
                criado_em=now,
                atualizado_em=now,
                oficina_id=oficina_id,
                mecanico_id=oficina_id,
                veiculo_id=veiculo.id,
                fotos=[],
                total_mao_obra=0,
                total_pecas=0,
                total=0,
            )
            db_session.add(os_row)
        await db_session.commit()

        result = await cliente_repo.list_with_stats(db_session, oficina_id)
        assert len(result) == 1
        assert result[0].total_os == 2

    async def test_list_with_stats_ultima_visita_only_from_concluida(self, db_session):
        """ultima_visita must be the max criado_em among OS with status='concluida' only."""
        from datetime import datetime, timezone

        from mecaniko.os.db import OSTable

        cliente_repo = ClienteRepository()
        veiculo_repo = VeiculoRepository()
        oficina_id = uuid4()

        cliente = await cliente_repo.create(db_session, **_cliente_data(oficina_id=oficina_id))
        veiculo = await veiculo_repo.create(
            db_session,
            placa="TST0002",
            marca="VW",
            modelo="Gol",
            ano=2018,
            cliente_id=cliente.id,
            oficina_id=oficina_id,
        )

        t_rascunho = datetime(2026, 4, 10, tzinfo=timezone.utc)
        t_concluida = datetime(2026, 3, 20, tzinfo=timezone.utc)

        db_session.add(OSTable(
            id=uuid4(),
            numero="OS-RASCUNHO1",
            status="rascunho",
            criado_em=t_rascunho,
            atualizado_em=t_rascunho,
            oficina_id=oficina_id,
            mecanico_id=oficina_id,
            veiculo_id=veiculo.id,
            fotos=[],
            total_mao_obra=0,
            total_pecas=0,
            total=0,
        ))
        db_session.add(OSTable(
            id=uuid4(),
            numero="OS-CONC1",
            status="concluida",
            criado_em=t_concluida,
            atualizado_em=t_concluida,
            oficina_id=oficina_id,
            mecanico_id=oficina_id,
            veiculo_id=veiculo.id,
            fotos=[],
            total_mao_obra=0,
            total_pecas=0,
            total=0,
        ))
        await db_session.commit()

        result = await cliente_repo.list_with_stats(db_session, oficina_id)
        assert len(result) == 1
        # Must NOT pick up t_rascunho — only the concluida timestamp counts
        assert result[0].ultima_visita is not None
        assert result[0].ultima_visita.replace(tzinfo=timezone.utc) == t_concluida.replace(tzinfo=timezone.utc)

    async def test_list_with_stats_ultima_visita_none_when_no_concluida(self, db_session):
        """ultima_visita must be None when no OS with status='concluida' exists for the client."""
        from datetime import datetime, timezone

        from mecaniko.os.db import OSTable

        cliente_repo = ClienteRepository()
        veiculo_repo = VeiculoRepository()
        oficina_id = uuid4()

        cliente = await cliente_repo.create(db_session, **_cliente_data(oficina_id=oficina_id))
        veiculo = await veiculo_repo.create(
            db_session,
            placa="TST0003",
            marca="Chevrolet",
            modelo="Onix",
            ano=2020,
            cliente_id=cliente.id,
            oficina_id=oficina_id,
        )

        now = datetime.now(timezone.utc)
        db_session.add(OSTable(
            id=uuid4(),
            numero="OS-RASCUNHO2",
            status="rascunho",
            criado_em=now,
            atualizado_em=now,
            oficina_id=oficina_id,
            mecanico_id=oficina_id,
            veiculo_id=veiculo.id,
            fotos=[],
            total_mao_obra=0,
            total_pecas=0,
            total=0,
        ))
        await db_session.commit()

        result = await cliente_repo.list_with_stats(db_session, oficina_id)
        assert len(result) == 1
        assert result[0].ultima_visita is None

    async def test_get_with_vehicles_returns_none_for_wrong_oficina(self, db_session):
        """get_with_vehicles() must return None when the client exists but in a different oficina."""
        cliente_repo = ClienteRepository()
        oficina_a = uuid4()
        oficina_b = uuid4()

        cliente = await cliente_repo.create(db_session, **_cliente_data(oficina_id=oficina_a))

        result = await cliente_repo.get_with_vehicles(db_session, cliente.id, oficina_b)
        assert result is None

    async def test_get_with_vehicles_returns_vehicle_stats(self, db_session):
        """get_with_vehicles() returns (ClienteTable, list[VeiculoStats]) with correct counts."""
        from datetime import datetime, timezone

        from mecaniko.clientes.repository import VeiculoStats
        from mecaniko.os.db import OSTable

        cliente_repo = ClienteRepository()
        veiculo_repo = VeiculoRepository()
        oficina_id = uuid4()

        cliente = await cliente_repo.create(db_session, **_cliente_data(oficina_id=oficina_id))
        veiculo = await veiculo_repo.create(
            db_session,
            placa="TST0004",
            marca="Toyota",
            modelo="Corolla",
            ano=2022,
            cliente_id=cliente.id,
            oficina_id=oficina_id,
        )

        t_concluida = datetime(2026, 2, 15, tzinfo=timezone.utc)
        db_session.add(OSTable(
            id=uuid4(),
            numero="OS-GTWV1",
            status="concluida",
            criado_em=t_concluida,
            atualizado_em=t_concluida,
            oficina_id=oficina_id,
            mecanico_id=oficina_id,
            veiculo_id=veiculo.id,
            fotos=[],
            total_mao_obra=0,
            total_pecas=0,
            total=0,
        ))
        await db_session.commit()

        result = await cliente_repo.get_with_vehicles(db_session, cliente.id, oficina_id)
        assert result is not None
        found_cliente, veiculos = result
        assert found_cliente.id == cliente.id
        assert len(veiculos) == 1
        v_stat = veiculos[0]
        assert isinstance(v_stat, VeiculoStats)
        assert v_stat.total_os == 1
        assert v_stat.ultima_visita is not None

    async def test_update_changes_nome_and_email(self, db_session):
        """update() must persist new nome and email and return the updated row."""
        cliente_repo = ClienteRepository()
        oficina_id = uuid4()

        cliente = await cliente_repo.create(
            db_session,
            nome="Nome Antigo",
            telefone="+5551988880020",
            oficina_id=oficina_id,
        )

        updated = await cliente_repo.update(
            db_session,
            cliente.id,
            nome="Nome Novo",
            email="novoemail@example.com",
        )

        assert updated is not None
        assert updated.nome == "Nome Novo"
        assert updated.email == "novoemail@example.com"

    async def test_update_returns_none_for_missing_id(self, db_session):
        """update() must return None when the given id does not exist."""
        cliente_repo = ClienteRepository()

        result = await cliente_repo.update(
            db_session,
            uuid4(),
            nome="Qualquer Nome",
            email=None,
        )
        assert result is None


# ---------------------------------------------------------------------------
# TestVeiculoRepositoryHistory
# ---------------------------------------------------------------------------


class TestVeiculoRepositoryHistory:
    """Tests for new history/creation methods on VeiculoRepository."""

    async def test_find_by_placa_with_history_returns_none_for_unknown_placa(self, db_session):
        """find_by_placa_with_history() must return None for a plate that does not exist."""
        veiculo_repo = VeiculoRepository()
        oficina_id = uuid4()

        result = await veiculo_repo.find_by_placa_with_history(
            db_session, "ZZZ9999", oficina_id
        )
        assert result is None

    async def test_find_by_placa_with_history_returns_vehicle_client_and_os(self, db_session):
        """find_by_placa_with_history() returns (VeiculoTable, ClienteTable, list[OSTable])."""
        from datetime import datetime, timezone

        from mecaniko.os.db import OSTable

        cliente_repo = ClienteRepository()
        veiculo_repo = VeiculoRepository()
        oficina_id = uuid4()

        cliente = await cliente_repo.create(db_session, **_cliente_data(oficina_id=oficina_id))
        veiculo = await veiculo_repo.create(
            db_session,
            placa="HIS0001",
            marca="Honda",
            modelo="Civic",
            ano=2021,
            cliente_id=cliente.id,
            oficina_id=oficina_id,
        )

        now = datetime.now(timezone.utc)
        for i in range(2):
            db_session.add(OSTable(
                id=uuid4(),
                numero=f"OS-HIS{i}",
                status="concluida",
                criado_em=now,
                atualizado_em=now,
                oficina_id=oficina_id,
                mecanico_id=oficina_id,
                veiculo_id=veiculo.id,
                fotos=[],
                total_mao_obra=0,
                total_pecas=0,
                total=0,
            ))
        await db_session.commit()

        result = await veiculo_repo.find_by_placa_with_history(
            db_session, "HIS0001", oficina_id
        )
        assert result is not None
        found_veiculo, found_cliente, os_list = result
        assert found_veiculo.id == veiculo.id
        assert found_cliente.id == cliente.id
        assert len(os_list) == 2

    async def test_find_by_placa_with_history_os_sorted_newest_first(self, db_session):
        """OS list returned by find_by_placa_with_history() must be sorted newest criado_em first."""
        from datetime import datetime, timezone

        from mecaniko.os.db import OSTable

        cliente_repo = ClienteRepository()
        veiculo_repo = VeiculoRepository()
        oficina_id = uuid4()

        cliente = await cliente_repo.create(db_session, **_cliente_data(oficina_id=oficina_id))
        veiculo = await veiculo_repo.create(
            db_session,
            placa="SRT0001",
            marca="Renault",
            modelo="Sandero",
            ano=2019,
            cliente_id=cliente.id,
            oficina_id=oficina_id,
        )

        t_old = datetime(2026, 1, 1, tzinfo=timezone.utc)
        t_new = datetime(2026, 4, 1, tzinfo=timezone.utc)

        db_session.add(OSTable(
            id=uuid4(),
            numero="OS-SRT-OLD",
            status="concluida",
            criado_em=t_old,
            atualizado_em=t_old,
            oficina_id=oficina_id,
            mecanico_id=oficina_id,
            veiculo_id=veiculo.id,
            fotos=[],
            total_mao_obra=0,
            total_pecas=0,
            total=0,
        ))
        db_session.add(OSTable(
            id=uuid4(),
            numero="OS-SRT-NEW",
            status="concluida",
            criado_em=t_new,
            atualizado_em=t_new,
            oficina_id=oficina_id,
            mecanico_id=oficina_id,
            veiculo_id=veiculo.id,
            fotos=[],
            total_mao_obra=0,
            total_pecas=0,
            total=0,
        ))
        await db_session.commit()

        result = await veiculo_repo.find_by_placa_with_history(
            db_session, "SRT0001", oficina_id
        )
        assert result is not None
        _, _, os_list = result
        assert len(os_list) == 2
        # Newest must come first
        assert os_list[0].criado_em >= os_list[1].criado_em

    async def test_create_for_oficina_raises_on_duplicate_placa(self, db_session):
        """create_for_oficina() must raise ValueError('Placa já cadastrada nesta oficina') on duplicate."""
        cliente_repo = ClienteRepository()
        veiculo_repo = VeiculoRepository()
        oficina_id = uuid4()

        cliente = await cliente_repo.create(db_session, **_cliente_data(oficina_id=oficina_id))
        await veiculo_repo.create_for_oficina(
            db_session,
            placa="DUP0001",
            marca="Ford",
            modelo="Fiesta",
            ano=2017,
            cor=None,
            cliente_id=cliente.id,
            oficina_id=oficina_id,
        )

        with pytest.raises(ValueError, match="Placa já cadastrada nesta oficina"):
            await veiculo_repo.create_for_oficina(
                db_session,
                placa="DUP0001",
                marca="Ford",
                modelo="Fiesta",
                ano=2017,
                cor=None,
                cliente_id=cliente.id,
                oficina_id=oficina_id,
            )

    async def test_create_for_oficina_allows_same_placa_in_different_oficina(self, db_session):
        """create_for_oficina() must allow the same plate when oficina_id differs."""
        cliente_repo = ClienteRepository()
        veiculo_repo = VeiculoRepository()
        oficina_a = uuid4()
        oficina_b = uuid4()

        cliente_a = await cliente_repo.create(db_session, **_cliente_data(oficina_id=oficina_a))
        cliente_b = await cliente_repo.create(
            db_session,
            nome="Outro Cliente",
            telefone="+5551988880030",
            oficina_id=oficina_b,
        )

        v1 = await veiculo_repo.create_for_oficina(
            db_session,
            placa="MULTI01",
            marca="Hyundai",
            modelo="HB20",
            ano=2020,
            cor=None,
            cliente_id=cliente_a.id,
            oficina_id=oficina_a,
        )
        v2 = await veiculo_repo.create_for_oficina(
            db_session,
            placa="MULTI01",
            marca="Hyundai",
            modelo="HB20",
            ano=2020,
            cor=None,
            cliente_id=cliente_b.id,
            oficina_id=oficina_b,
        )

        assert v1.id != v2.id
