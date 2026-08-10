"""Failing tests for src.mecaniko.scheduler — Module 5 WhatsApp Automation.

RED by design. The file src/mecaniko/scheduler.py does not exist yet.
Every test will fail with ModuleNotFoundError until the implementer creates it.
"""

import logging
from unittest.mock import AsyncMock, MagicMock, patch

# This import will fail until src/mecaniko/scheduler.py is created.
from mecaniko.scheduler import make_scheduler, send_pending_lembretes  # noqa: F401

# ---------------------------------------------------------------------------
# Fixtures
# ---------------------------------------------------------------------------


def _make_settings():
    s = MagicMock()
    s.database_url = "sqlite+aiosqlite:///:memory:"
    s.twilio_account_sid = None
    s.twilio_auth_token = None
    s.twilio_whatsapp_from = "whatsapp:+14155238886"
    # Real int — make_scheduler compares this against 0 to decide whether to
    # register the audit-purge job. A bare MagicMock raises on `> 0`.
    s.audit_log_retention_days = 540
    return s


def _make_lembrete(id_: str, telefone: str, veiculo: str, dias: int = 30):
    lembrete = MagicMock()
    lembrete.id = id_
    lembrete.cliente_telefone = telefone
    lembrete.veiculo_descricao = veiculo
    lembrete.dias = dias
    return lembrete


# ---------------------------------------------------------------------------
# TestMakeScheduler
# ---------------------------------------------------------------------------


class TestMakeScheduler:
    """make_scheduler must return an AsyncIOScheduler with the pending job configured."""

    def test_make_scheduler_returns_scheduler(self):
        """make_scheduler must return an APScheduler AsyncIOScheduler instance."""
        from apscheduler.schedulers.asyncio import AsyncIOScheduler

        settings = _make_settings()
        scheduler = make_scheduler(settings, MagicMock())
        assert isinstance(scheduler, AsyncIOScheduler)

    def test_make_scheduler_has_send_pending_lembretes_job(self):
        """The scheduler must have at least one job registered."""
        settings = _make_settings()
        scheduler = make_scheduler(settings, MagicMock())
        jobs = scheduler.get_jobs()
        assert len(jobs) >= 1

    def test_make_scheduler_job_interval_is_5_minutes(self):
        """The registered job must fire every 5 minutes (interval trigger)."""
        settings = _make_settings()
        scheduler = make_scheduler(settings, MagicMock())
        jobs = scheduler.get_jobs()
        assert len(jobs) >= 1
        # Check the trigger is interval-based with 5-minute interval
        job = jobs[0]
        trigger = job.trigger
        # APScheduler IntervalTrigger stores interval as a timedelta
        import datetime
        expected = datetime.timedelta(minutes=5)
        assert trigger.interval == expected


# ---------------------------------------------------------------------------
# TestSendPendingLembretes
# ---------------------------------------------------------------------------


class TestSendPendingLembretes:
    """send_pending_lembretes sends all pending lembretes and marks them sent."""

    async def test_sends_two_pending_lembretes(self):
        """Given 2 pending lembretes, send_template must be called exactly twice."""
        lembretes = [
            _make_lembrete("id-1", "+5511111111111", "Gol 2018", 30),
            _make_lembrete("id-2", "+5522222222222", "Uno 2010", 60),
        ]

        mock_whatsapp = MagicMock()
        mock_lembrete_repo = AsyncMock()
        mock_lembrete_repo.list_pending.return_value = lembretes
        mock_lembrete_repo.mark_sent = AsyncMock()

        settings = _make_settings()

        mock_engine = MagicMock()
        with (
            patch("mecaniko.scheduler.LembreteRepository", return_value=mock_lembrete_repo),
            patch("mecaniko.scheduler.make_whatsapp_client", return_value=mock_whatsapp),
            patch("mecaniko.scheduler.get_session_factory") as mock_factory,
            # Business-hours gating uses wall-clock time + DB lookups; stub it
            # so these tests deterministically exercise the send/mark path.
            patch("mecaniko.scheduler._within_business_hours_for", return_value=True),
        ):
            mock_session = AsyncMock()
            mock_factory.return_value.return_value = mock_session

            await send_pending_lembretes(settings, mock_engine)

        assert mock_whatsapp.send_template.call_count == 2
        assert mock_lembrete_repo.mark_sent.call_count == 2

    async def test_no_lembretes_no_send_template_call(self):
        """Given 0 pending lembretes, send_template must not be called."""
        mock_whatsapp = MagicMock()
        mock_lembrete_repo = AsyncMock()
        mock_lembrete_repo.list_pending.return_value = []

        settings = _make_settings()

        mock_engine = MagicMock()
        with (
            patch("mecaniko.scheduler.LembreteRepository", return_value=mock_lembrete_repo),
            patch("mecaniko.scheduler.make_whatsapp_client", return_value=mock_whatsapp),
            patch("mecaniko.scheduler.get_session_factory") as mock_factory,
        ):
            mock_session = AsyncMock()
            mock_factory.return_value.return_value = mock_session

            await send_pending_lembretes(settings, mock_engine)

        mock_whatsapp.send_template.assert_not_called()

    async def test_exception_on_send_does_not_stop_remaining(self, caplog):
        """When send_template raises for the first lembrete, the second must still be processed."""
        lembretes = [
            _make_lembrete("id-1", "+5511111111111", "Gol 2018", 30),
            _make_lembrete("id-2", "+5522222222222", "Uno 2010", 60),
        ]

        mock_whatsapp = MagicMock()
        # First call raises, second succeeds (returns a real message SID).
        mock_whatsapp.send_template.side_effect = [Exception("Twilio error"), "SM_ok_sid"]

        mock_lembrete_repo = AsyncMock()
        mock_lembrete_repo.list_pending.return_value = lembretes
        mock_lembrete_repo.mark_sent = AsyncMock()

        settings = _make_settings()

        mock_engine = MagicMock()
        with (
            patch("mecaniko.scheduler.LembreteRepository", return_value=mock_lembrete_repo),
            patch("mecaniko.scheduler.make_whatsapp_client", return_value=mock_whatsapp),
            patch("mecaniko.scheduler.get_session_factory") as mock_factory,
            patch("mecaniko.scheduler._within_business_hours_for", return_value=True),
            caplog.at_level(logging.ERROR, logger="mecaniko.scheduler"),
        ):
            mock_session = AsyncMock()
            mock_factory.return_value.return_value = mock_session

            # Must NOT raise even though first send failed
            await send_pending_lembretes(settings, mock_engine)

        # Second lembrete must still be sent
        assert mock_whatsapp.send_template.call_count == 2
        # Only the successful one should be marked sent
        assert mock_lembrete_repo.mark_sent.call_count == 1
        # Error must be logged
        error_records = [r for r in caplog.records if r.levelno >= logging.ERROR]
        assert len(error_records) >= 1

    async def test_failed_send_is_not_marked_sent(self, caplog):
        """When send_template returns None (Twilio failure, not an exception),
        the reminder must be LEFT PENDING — not marked sent — so the next tick
        retries it. Regression guard for the H-5 silent-data-loss bug."""
        lembretes = [_make_lembrete("id-1", "+5511111111111", "Gol 2018", 30)]

        mock_whatsapp = MagicMock()
        # Twilio client returns None after exhausting its retries.
        mock_whatsapp.send_template.return_value = None

        mock_lembrete_repo = AsyncMock()
        mock_lembrete_repo.list_pending.return_value = lembretes
        mock_lembrete_repo.mark_sent = AsyncMock()

        settings = _make_settings()

        mock_engine = MagicMock()
        with (
            patch("mecaniko.scheduler.LembreteRepository", return_value=mock_lembrete_repo),
            patch("mecaniko.scheduler.make_whatsapp_client", return_value=mock_whatsapp),
            patch("mecaniko.scheduler.get_session_factory") as mock_factory,
            patch("mecaniko.scheduler._within_business_hours_for", return_value=True),
        ):
            mock_session = AsyncMock()
            mock_factory.return_value.return_value = mock_session

            await send_pending_lembretes(settings, mock_engine)

        mock_whatsapp.send_template.assert_called_once()
        # The failed send must NOT be marked sent.
        mock_lembrete_repo.mark_sent.assert_not_called()


# ---------------------------------------------------------------------------
# TestSendPendingLembretesCancelado
# ---------------------------------------------------------------------------


class TestSendPendingLembretesCancelado:
    """send_pending_lembretes must not send cancelled lembretes.

    RED: list_pending does not yet filter by cancelado=False, so the scheduler
    would attempt to call send_template for a cancelled lembrete.
    """

    async def test_skips_cancelled_lembrete(self):
        """A lembrete with cancelado=True must never trigger send_template, even if
        enviado=False and enviar_em is in the past.
        """
        from datetime import datetime, timedelta, timezone

        past = datetime.now(timezone.utc) - timedelta(days=1)

        lembrete = MagicMock()
        lembrete.id = "lembrete-cancelled-1"
        lembrete.cancelado = True
        lembrete.enviado = False
        lembrete.enviar_em = past
        lembrete.cliente_telefone = "+5511999999999"
        lembrete.veiculo_descricao = "Gol 2018"
        lembrete.dias = 30

        mock_whatsapp = MagicMock()
        mock_lembrete_repo = AsyncMock()
        mock_lembrete_repo.list_pending.return_value = [lembrete]
        mock_lembrete_repo.mark_sent = AsyncMock()

        settings = _make_settings()

        mock_engine = MagicMock()
        with (
            patch("mecaniko.scheduler.LembreteRepository", return_value=mock_lembrete_repo),
            patch("mecaniko.scheduler.make_whatsapp_client", return_value=mock_whatsapp),
            patch("mecaniko.scheduler.get_session_factory") as mock_factory,
        ):
            mock_session = AsyncMock()
            mock_factory.return_value.return_value = mock_session

            await send_pending_lembretes(settings, mock_engine)

        mock_whatsapp.send_template.assert_not_called()
