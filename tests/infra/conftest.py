"""Conftest for tests/infra — provides a lifespan-aware ASGITransport for lifespan tests."""

import pytest
from httpx import ASGITransport


class _LifespanASGITransport(ASGITransport):
    """ASGITransport subclass that triggers ASGI lifespan on enter/exit."""

    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        self._lifespan_cm = None

    async def __aenter__(self):
        self._lifespan_cm = self.app.router.lifespan_context(self.app)
        await self._lifespan_cm.__aenter__()
        return self

    async def aclose(self) -> None:
        if self._lifespan_cm is not None:
            await self._lifespan_cm.__aexit__(None, None, None)
            self._lifespan_cm = None


@pytest.fixture(autouse=True)
def patch_asgi_transport_for_lifespan(monkeypatch):
    """Replace ASGITransport in test_lifespan module with a lifespan-aware version."""
    import tests.infra.test_lifespan as test_lifespan_module

    monkeypatch.setattr(test_lifespan_module, "ASGITransport", _LifespanASGITransport)
