"""APScheduler setup for maintenance reminder jobs."""

import logging
from datetime import datetime, timezone

from apscheduler.schedulers.asyncio import AsyncIOScheduler

from mecaniko.database import get_engine, get_session_factory
from mecaniko.os.repository import LembreteRepository
from mecaniko.os.templates import TEMPLATE_LEMBRETE, build_vars
from mecaniko.whatsapp import make_whatsapp_client

logger = logging.getLogger(__name__)


def make_scheduler(settings) -> AsyncIOScheduler:
    scheduler = AsyncIOScheduler()
    scheduler.add_job(
        send_pending_lembretes,
        "interval",
        minutes=5,
        args=[settings],
        id="send_pending_lembretes",
    )
    return scheduler


async def send_pending_lembretes(settings) -> None:
    engine = get_engine(settings.database_url)
    repo = LembreteRepository()
    whatsapp = make_whatsapp_client(settings)
    now = datetime.now(timezone.utc)

    factory = get_session_factory(engine)
    session = factory()
    try:
        pending = await repo.list_pending(session, now)
        for lembrete in pending:
            if lembrete.cancelado is True:
                continue
            try:
                variables = build_vars(
                    TEMPLATE_LEMBRETE,
                    lembrete,
                    oficina_nome="",
                    dias=lembrete.dias,
                )
                whatsapp.send_template(
                    to=lembrete.cliente_telefone,
                    template=TEMPLATE_LEMBRETE,
                    variables=variables,
                )
                await repo.mark_sent(session, lembrete.id)
            except Exception as exc:
                logger.error(
                    "scheduler.send_pending_lembretes failed lembrete_id=%s reason=%s",
                    lembrete.id,
                    exc,
                )
    finally:
        try:
            await session.close()
        except Exception:
            pass
        try:
            await engine.dispose()
        except Exception:
            pass
