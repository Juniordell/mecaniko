"""Failing tests for src.mecaniko.os.repository.

These tests are RED by design.  The ORM layer (src.mecaniko.os.db) and the
repository module (src.mecaniko.os.repository) do not exist yet.  Every test
will fail with ModuleNotFoundError until the implementer creates those modules.
"""

from datetime import datetime, timezone
from decimal import Decimal
from uuid import uuid4

import pytest
from mecaniko.database import get_engine, get_session_factory, init_db
from mecaniko.os.repository import OSRepository

IN_MEMORY_URL = "sqlite+aiosqlite:///:memory:"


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
        "descricao": "Troca de pastilha de freio",
        "tipo": "peca",
        "quantidade": Decimal("4"),
        "valor_unitario": Decimal("45.00"),
        "valor_total": Decimal("180.00"),
    }
    base.update(overrides)
    return base


# ---------------------------------------------------------------------------
# TestOSRepository
# ---------------------------------------------------------------------------

class TestOSRepository:
    """Repository operations for the OrdemServico ORM model."""

    async def test_create_os(self, db_session):
        """create() must persist an OS with status 'rascunho' and auto-generated numero."""
        repo = OSRepository()
        data = _os_data()
        row = await repo.create(db_session, **data)

        assert row.id is not None
        assert row.status == "rascunho"
        # numero must follow the "OS-XXXX" pattern (at least 'OS-' prefix).
        assert row.numero.startswith("OS-")

    async def test_find_by_id(self, db_session):
        """find_by_id() must return the previously created OS."""
        repo = OSRepository()
        created = await repo.create(db_session, **_os_data())

        found = await repo.find_by_id(db_session, created.id)
        assert found is not None
        assert found.id == created.id

    async def test_find_by_id_not_found(self, db_session):
        """find_by_id() with an unknown UUID must return None."""
        repo = OSRepository()
        result = await repo.find_by_id(db_session, uuid4())
        assert result is None

    async def test_add_foto(self, db_session):
        """add_foto() must append a URL to the OS fotos list."""
        repo = OSRepository()
        created = await repo.create(db_session, **_os_data())

        foto_url = "https://example.com/foto.jpg"
        await repo.add_foto(db_session, created.id, foto_url)

        row = await repo.find_by_id(db_session, created.id)
        assert foto_url in row.fotos

    async def test_set_voz_url(self, db_session):
        """set_voz_url() must persist the audio URL on the OS row."""
        repo = OSRepository()
        created = await repo.create(db_session, **_os_data())

        voz_url = "https://storage.example.com/audio/os-001.ogg"
        await repo.set_voz_url(db_session, created.id, voz_url)

        row = await repo.find_by_id(db_session, created.id)
        assert row.voz_url == voz_url

    async def test_set_ai_fields(self, db_session):
        """set_ai_fields() must persist transcript, tipo_servico, and descricao."""
        repo = OSRepository()
        created = await repo.create(db_session, **_os_data())

        await repo.set_ai_fields(
            db_session,
            created.id,
            transcript="Freios desgastados, barulho ao frear",
            tipo_servico="freios",
            descricao="Substituição completa das pastilhas dianteiras",
        )

        row = await repo.find_by_id(db_session, created.id)
        assert row.descricao_transcrita == "Freios desgastados, barulho ao frear"
        assert row.tipo_servico == "freios"
        assert row.descricao_estruturada == "Substituição completa das pastilhas dianteiras"

    async def test_add_item(self, db_session):
        """add_item() must add an ItemOS row associated to the OS."""
        repo = OSRepository()
        created = await repo.create(db_session, **_os_data())

        await repo.add_item(db_session, created.id, _item_data())

        row = await repo.find_by_id(db_session, created.id)
        assert len(row.itens) == 1
        assert row.itens[0].descricao == "Troca de pastilha de freio"

    async def test_update_totals(self, db_session):
        """update_totals() must persist mao_obra, pecas, and total values."""
        repo = OSRepository()
        created = await repo.create(db_session, **_os_data())

        await repo.update_totals(
            db_session,
            created.id,
            mao_obra=Decimal("100"),
            pecas=Decimal("200"),
            total=Decimal("300"),
        )

        row = await repo.find_by_id(db_session, created.id)
        assert row.total_mao_obra == Decimal("100")
        assert row.total_pecas == Decimal("200")
        assert row.total == Decimal("300")

    async def test_set_aprovacao_token(self, db_session):
        """set_aprovacao_token() must set token, expiry, flip status to 'aguardando_aprovacao'."""
        repo = OSRepository()
        created = await repo.create(db_session, **_os_data())

        token = uuid4()
        expira_em = datetime.now(timezone.utc)
        await repo.set_aprovacao_token(db_session, created.id, token, expira_em)

        row = await repo.find_by_id(db_session, created.id)
        assert str(row.token_aprovacao) == str(token)
        assert row.status == "aguardando_aprovacao"
        assert row.token_expira_em is not None

    async def test_find_by_token(self, db_session):
        """find_by_token() must return the OS that owns the given approval token."""
        repo = OSRepository()
        created = await repo.create(db_session, **_os_data())

        token = uuid4()
        expira_em = datetime.now(timezone.utc)
        await repo.set_aprovacao_token(db_session, created.id, token, expira_em)

        found = await repo.find_by_token(db_session, token)
        assert found is not None
        assert found.id == created.id

    async def test_find_by_token_not_found(self, db_session):
        """find_by_token() with an unknown token UUID must return None."""
        repo = OSRepository()
        result = await repo.find_by_token(db_session, uuid4())
        assert result is None

    async def test_registrar_aprovacao(self, db_session):
        """registrar_aprovacao() must set 'aprovada', store sig/IP/timestamp, and mark items."""
        repo = OSRepository()
        created = await repo.create(db_session, **_os_data())

        # Add an item so we can approve it by ID.
        await repo.add_item(db_session, created.id, _item_data())
        row_with_item = await repo.find_by_id(db_session, created.id)
        item_id = row_with_item.itens[0].id

        await repo.registrar_aprovacao(
            db_session,
            created.id,
            assinatura="Adriano Silva",
            ip="127.0.0.1",
            itens_aprovados=[item_id],
        )

        row = await repo.find_by_id(db_session, created.id)
        assert row.status == "aprovada"
        assert row.assinatura_digital == "Adriano Silva"
        assert row.ip_aprovacao == "127.0.0.1"
        assert row.aprovado_em is not None
        assert row.itens[0].aprovado is True

    async def test_list_by_oficina(self, db_session):
        """list_by_oficina() must return only the OS rows belonging to the given oficina."""
        repo = OSRepository()
        oficina_id = uuid4()
        other_oficina_id = uuid4()

        for _ in range(3):
            await repo.create(db_session, **_os_data(oficina_id=oficina_id))

        await repo.create(db_session, **_os_data(oficina_id=other_oficina_id))

        results = await repo.list_by_oficina(db_session, oficina_id)
        assert len(results) == 3
        for row in results:
            assert str(row.oficina_id) == str(oficina_id)
