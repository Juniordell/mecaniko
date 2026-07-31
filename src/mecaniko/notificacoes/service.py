"""Best-effort notification emission for domain events.

Call `notify_safe` from event sites (approval submitted, WhatsApp
received, lembrete sent). It must NEVER break the main flow — a failed
notification insert is logged and swallowed; the approval/message/
reminder itself always wins.
"""

import logging
from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession

from mecaniko.notificacoes.repository import NotificacaoRepository

logger = logging.getLogger(__name__)

_repo = NotificacaoRepository()


async def notify_safe(
    session: AsyncSession,
    oficina_id: UUID,
    *,
    tipo: str,
    titulo: str,
    corpo: str | None = None,
    href: str | None = None,
) -> None:
    try:
        await _repo.create(
            session, oficina_id, tipo=tipo, titulo=titulo, corpo=corpo, href=href
        )
    except Exception:  # noqa: BLE001 — deliberately broad: side-channel only
        logger.warning(
            "notificacao.create_failed oficina=%s tipo=%s", oficina_id, tipo,
            exc_info=True,
        )
