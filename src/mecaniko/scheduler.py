"""APScheduler setup for maintenance reminder jobs."""

import logging
from datetime import datetime, timedelta, timezone
from zoneinfo import ZoneInfo

from apscheduler.schedulers.asyncio import AsyncIOScheduler
from sqlalchemy.ext.asyncio import AsyncEngine

from mecaniko.audit.repository import AuditRepository
from mecaniko.database import get_session_factory
from mecaniko.notificacoes.service import notify_safe
from mecaniko.oficinas.db import OficinasTable
from mecaniko.os.db import OSTable
from mecaniko.os.repository import LembreteRepository
from mecaniko.os.templates import TEMPLATE_LEMBRETE, build_vars
from mecaniko.whatsapp import make_whatsapp_client

logger = logging.getLogger(__name__)

_TZ_BR = ZoneInfo("America/Sao_Paulo")
# Defaults applied when an oficina hasn't configured its hours yet.
# Mon-Sat 08:00-18:00 (Brazilian convention for independent shops).
_DEFAULT_HORA_INICIO = 8
_DEFAULT_HORA_FIM = 18  # exclusive
_DEFAULT_DIAS = "1,2,3,4,5,6"  # ISO Monday=1..Saturday=6


def _parse_hour(hhmm: str | None, fallback: int) -> int:
    if not hhmm:
        return fallback
    try:
        return int(hhmm.split(":", 1)[0])
    except (ValueError, IndexError):
        return fallback


def _within_business_hours_for(
    oficina: OficinasTable | None,
    now: datetime,
) -> bool:
    """Check whether *now* falls inside the oficina's working window
    (Brasília time). Falls back to global defaults when oficina is None
    or has no configured hours."""
    local = now.astimezone(_TZ_BR)
    inicio = _parse_hour(getattr(oficina, "horario_inicio", None), _DEFAULT_HORA_INICIO)
    fim = _parse_hour(getattr(oficina, "horario_fim", None), _DEFAULT_HORA_FIM)
    dias_raw = getattr(oficina, "dias_funcionamento", None) or _DEFAULT_DIAS
    try:
        dias_set = {int(d) for d in dias_raw.split(",") if d.strip()}
    except ValueError:
        dias_set = {1, 2, 3, 4, 5, 6}
    iso_weekday = local.isoweekday()  # Mon=1..Sun=7
    if iso_weekday not in dias_set:
        return False
    return inicio <= local.hour < fim


def make_scheduler(settings, engine: AsyncEngine) -> AsyncIOScheduler:
    scheduler = AsyncIOScheduler()
    scheduler.add_job(
        send_pending_lembretes,
        "interval",
        minutes=5,
        args=[settings, engine],
        id="send_pending_lembretes",
    )

    retention_days = getattr(settings, "audit_log_retention_days", 540)
    if retention_days and retention_days > 0:
        # Daily at 03:15 BRT — well outside business hours for every BR
        # oficina so the DELETE doesn't compete with workflow reads.
        scheduler.add_job(
            purge_audit_log,
            "cron",
            hour=3,
            minute=15,
            timezone=_TZ_BR,
            args=[settings, engine],
            id="purge_audit_log",
        )
    return scheduler


async def send_pending_lembretes(settings, engine: AsyncEngine) -> None:
    repo = LembreteRepository()
    whatsapp = make_whatsapp_client(settings)
    now = datetime.now(timezone.utc)

    factory = get_session_factory(engine)
    session = factory()
    try:
        pending = await repo.list_pending(session, now)
        # Cache oficina lookups so multiple lembretes for the same shop only
        # query once per tick.
        oficina_cache: dict = {}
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

            # Per-oficina business-hours check. Fetch OS → oficina once per
            # unique oficina_id; defaults to Mon-Sat 08-18 BRT when not
            # configured.
            os_row = await session.get(OSTable, lembrete.os_id)
            if os_row is None:
                continue
            oficina_id = os_row.oficina_id
            if oficina_id not in oficina_cache:
                oficina_cache[oficina_id] = await session.get(OficinasTable, oficina_id)
            if not _within_business_hours_for(oficina_cache[oficina_id], now):
                # Outside this oficina's window — wait for next tick.
                continue

            try:
                variables = build_vars(
                    TEMPLATE_LEMBRETE,
                    lembrete,
                    oficina_nome="",
                    dias=lembrete.dias,
                )
                sid = whatsapp.send_template(
                    to=lembrete.cliente_telefone,
                    template=TEMPLATE_LEMBRETE,
                    variables=variables,
                )
                # send_template returns a message SID on success and None when
                # it exhausted its retries (Twilio failure). Only mark the
                # reminder sent — and notify — when it actually went out;
                # otherwise leave it pending so the next tick retries, instead
                # of silently dropping the customer's reminder.
                if sid:
                    await repo.mark_sent(session, lembrete.id)
                    await notify_safe(
                        session,
                        oficina_id,
                        tipo="lembrete_enviado",
                        titulo="Lembrete de retorno enviado",
                        corpo=f"Cliente {lembrete.cliente_telefone}",
                        href=f"/os/{lembrete.os_id}",
                    )
                    await session.commit()
                else:
                    logger.warning(
                        "scheduler.send_pending_lembretes not sent (left pending) "
                        "lembrete_id=%s",
                        lembrete.id,
                    )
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


async def purge_audit_log(settings, engine: AsyncEngine) -> None:
    """Delete audit entries older than settings.audit_log_retention_days.

    Runs nightly. PII (user_email / user_role) is dropped at the same
    time — LGPD minimization principle. Safe to run with no audit_log
    table (early dev) because the DELETE simply matches zero rows.
    """
    retention_days = getattr(settings, "audit_log_retention_days", 540)
    cutoff = datetime.now(timezone.utc) - timedelta(days=retention_days)
    factory = get_session_factory(engine)
    session = factory()
    try:
        deleted = await AuditRepository().delete_older_than(session, cutoff)
        if deleted:
            logger.info(
                "scheduler.purge_audit_log deleted=%s cutoff=%s",
                deleted,
                cutoff.isoformat(),
            )
    except Exception:
        logger.exception("scheduler.purge_audit_log failed")
    finally:
        try:
            await session.close()
        except Exception:
            pass
