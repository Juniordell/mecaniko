"""Failing tests for FastAPI lifespan scheduler integration (FR-01).

RED by design. The lifespan in mecaniko.api.main does not call make_scheduler at all.
Every test in this module will fail until the implementer wires the scheduler into
the lifespan context manager.
"""

from unittest.mock import MagicMock, patch

import pytest
from httpx import ASGITransport, AsyncClient

from mecaniko.api.main import app


# ---------------------------------------------------------------------------
# TestLifespanScheduler
# ---------------------------------------------------------------------------


class TestLifespanScheduler:
    """FastAPI lifespan must start the scheduler on enter and shut it down on exit.

    RED: main.py lifespan does not import or call make_scheduler at all.
    Both tests will fail with AssertionError until the implementer adds scheduler
    wiring to the lifespan context manager.
    """

    @pytest.mark.fast
    async def test_scheduler_starts_on_lifespan_enter(self):
        """The scheduler's .start() must be called exactly once while the app is live.

        Patch mecaniko.api.main.make_scheduler to inject a MagicMock scheduler,
        then verify .start() was called during lifespan startup.

        RED: lifespan never calls make_scheduler, so start() is never invoked.
        """
        mock_scheduler = MagicMock()

        with patch("mecaniko.api.main.make_scheduler", return_value=mock_scheduler):
            async with AsyncClient(
                transport=ASGITransport(app=app), base_url="http://test"
            ) as client:
                resp = await client.get("/health")
                assert resp.status_code == 200

        mock_scheduler.start.assert_called_once()

    @pytest.mark.fast
    async def test_scheduler_shuts_down_on_lifespan_exit(self):
        """The scheduler's .shutdown() must be called once after the async-with block exits.

        RED: lifespan never calls make_scheduler, so shutdown() is never invoked.
        """
        mock_scheduler = MagicMock()

        with patch("mecaniko.api.main.make_scheduler", return_value=mock_scheduler):
            async with AsyncClient(
                transport=ASGITransport(app=app), base_url="http://test"
            ) as client:
                # Just confirm the app is alive; we care about teardown
                await client.get("/health")

        # After the async-with block the lifespan has exited
        mock_scheduler.shutdown.assert_called_once()
