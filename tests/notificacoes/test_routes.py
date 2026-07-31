"""Tests for /api/notificacoes — list, mark-read (tenant-scoped), mark-all."""

from datetime import datetime, timezone
from types import SimpleNamespace
from unittest.mock import AsyncMock, patch
from uuid import UUID, uuid4

import pytest
from httpx import ASGITransport, AsyncClient

from mecaniko.api.main import app
from mecaniko.auth import get_current_user
from mecaniko.notificacoes.routes import get_session
from mecaniko.notificacoes.service import notify_safe

_OFICINA_ID = UUID("00000000-0000-0000-0000-000000000001")


@pytest.fixture
def mock_session():
    return AsyncMock()


@pytest.fixture
async def client(mock_session):
    app.dependency_overrides[get_current_user] = lambda: SimpleNamespace(
        oficina_id=_OFICINA_ID
    )
    app.dependency_overrides[get_session] = lambda: mock_session
    async with AsyncClient(
        transport=ASGITransport(app=app), base_url="http://test"
    ) as c:
        yield c
    app.dependency_overrides.clear()


def _row(*, lida: bool = False) -> SimpleNamespace:
    return SimpleNamespace(
        id=uuid4(),
        oficina_id=_OFICINA_ID,
        tipo="os_aprovada",
        titulo="OS 2026-0042 aprovada pelo cliente",
        corpo="Orcamento aprovado pelo link de aprovacao.",
        href="/os/abc",
        lida=lida,
        criado_em=datetime.now(timezone.utc),
    )


async def test_list_returns_items_and_unread_count(client):
    rows = [_row(), _row(lida=True)]
    with patch(
        "mecaniko.notificacoes.routes.NotificacaoRepository"
    ) as repo_cls:
        repo = repo_cls.return_value
        repo.list_by_oficina = AsyncMock(return_value=rows)
        repo.count_unread = AsyncMock(return_value=1)
        resp = await client.get("/api/notificacoes")
    assert resp.status_code == 200
    body = resp.json()
    assert body["nao_lidas"] == 1
    assert len(body["itens"]) == 2
    assert body["itens"][0]["titulo"] == rows[0].titulo
    assert body["itens"][0]["lida"] is False
    repo.list_by_oficina.assert_awaited_once()
    # tenant scoping: repository is always called with the caller's oficina
    assert repo.list_by_oficina.await_args.args[1] == _OFICINA_ID


async def test_marcar_lida_204_and_commits(client, mock_session):
    with patch(
        "mecaniko.notificacoes.routes.NotificacaoRepository"
    ) as repo_cls:
        repo_cls.return_value.mark_read = AsyncMock(return_value=True)
        resp = await client.post(f"/api/notificacoes/{uuid4()}/ler")
    assert resp.status_code == 204
    mock_session.commit.assert_awaited()


async def test_marcar_lida_404_when_not_owned(client, mock_session):
    """mark_read returns False for ids outside the tenant — must 404,
    never touch cross-tenant rows (CLAUDE.md rule 1)."""
    with patch(
        "mecaniko.notificacoes.routes.NotificacaoRepository"
    ) as repo_cls:
        repo_cls.return_value.mark_read = AsyncMock(return_value=False)
        resp = await client.post(f"/api/notificacoes/{uuid4()}/ler")
    assert resp.status_code == 404
    mock_session.commit.assert_not_awaited()


async def test_ler_todas_204(client, mock_session):
    with patch(
        "mecaniko.notificacoes.routes.NotificacaoRepository"
    ) as repo_cls:
        repo_cls.return_value.mark_all_read = AsyncMock(return_value=3)
        resp = await client.post("/api/notificacoes/ler-todas")
    assert resp.status_code == 204
    mock_session.commit.assert_awaited()


async def test_notify_safe_never_raises():
    """A failed insert must not break the calling flow (approval,
    webhook, scheduler) — it logs and swallows."""
    session = AsyncMock()
    with patch(
        "mecaniko.notificacoes.service._repo.create",
        AsyncMock(side_effect=RuntimeError("db down")),
    ):
        await notify_safe(
            session,
            _OFICINA_ID,
            tipo="chat_recebido",
            titulo="Nova mensagem",
        )
