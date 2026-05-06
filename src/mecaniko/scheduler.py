"""APScheduler setup for maintenance reminder jobs."""

import logging
from datetime import datetime, timezone
from zoneinfo import ZoneInfo

from apscheduler.schedulers.asyncio import AsyncIOScheduler
from sqlalchemy.ext.asyncio import AsyncEngine

from mecaniko.database import get_session_factory
from mecaniko.os.repository import LembreteRepository
from mecaniko.os.templates import TEMPLATE_LEMBRETE, build_vars
from mecaniko.whatsapp import make_whatsapp_client

logger = logging.getLogger(__name__)

_TZ_BR = ZoneInfo("America/Sao_Paulo")
# Window of acceptable send hours (Brasília). Lembretes outside this range
# wait until the next 5-min tick that lands inside the window.
_LEMBRETE_HORA_INICIO = 8
_LEMBRETE_HORA_FIM = 18  # exclusive — last send happens at 17:5x


def _within_business_hours(now: datetime) -> bool:
    local = now.astimezone(_TZ_BR)
    if local.weekday() >= 6:  # Sunday
        return False
    return _LEMBRETE_HORA_INICIO <= local.hour < _LEMBRETE_HORA_FIM


def make_scheduler(settings, engine: AsyncEngine) -> AsyncIOScheduler:
    scheduler = AsyncIOScheduler()
    scheduler.add_job(
        send_pending_lembretes,
        "interval",
        minutes=5,
        args=[settings, engine],
        id="send_pending_lembretes",
    )
    return scheduler


async def send_pending_lembretes(settings, engine: AsyncEngine) -> None:
    repo = LembreteRepository()
    whatsapp = make_whatsapp_client(settings)
    now = datetime.now(timezone.utc)

    if not _within_business_hours(now):
        # Out of business hours (Brasília) or Sunday — skip silently. The
        # next 5-min tick that lands inside the window will dispatch.
        return

    factory = get_session_factory(engine)
    session = factory()
    try:
        pending = await repo.list_pending(session, now)
        for lembrete in pending:
            if lembrete.cancelado is True:
                continue
            if not lembrete.cliente_telefone.startswith("+55"):
                logger.warning(
                    "scheduler.skip_non_br lembrete_id=%s telefone=%s",
                    lembrete.id,
                    lembrete.cliente_telefone,
                )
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
