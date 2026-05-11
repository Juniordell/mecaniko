"""ChatService — orchestrates outbound message send.

Wraps `whatsapp.send_template_async` so that:
1. Body always carries the workshop branding header.
2. Every outbound is persisted in chat_messages with the Twilio SID.
3. 24h window check is honored — freeform sends outside the window are
   rejected (the WhatsApp policy would reject them at Twilio's side too,
   but we surface a clear error earlier).

Callers should prefer this over directly invoking `whatsapp_client`.
"""

from __future__ import annotations

import logging
from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession

from mecaniko.chat.repository import ChatRepository, is_within_window
from mecaniko.whatsapp import _MESSAGES, _render_body

logger = logging.getLogger(__name__)


def with_branding(oficina_nome: str, body: str) -> str:
    """Always prepend the workshop name so the customer knows who's writing.

    Mecaniko's shared WhatsApp number means every send looks the same at
    the OS level. The branding header makes each oficina distinguishable
    in the customer's chat thread.
    """
    name = (oficina_nome or "Sua oficina").strip()
    return f"🔧 *{name}*\n\n{body}"


class ChatService:
    def __init__(self, whatsapp, repo: ChatRepository, status_callback_url: str | None = None):
        self.whatsapp = whatsapp
        self.repo = repo
        self.status_callback_url = status_callback_url

    async def send_freeform(
        self,
        session: AsyncSession,
        *,
        oficina_id: UUID,
        oficina_nome: str,
        cliente_id: UUID,
        cliente_telefone: str,
        body: str,
    ) -> tuple[bool, str | None]:
        """Send a freeform message. Returns (ok, message_sid).

        Rejected if cliente hasn't replied in the last 24h — WhatsApp
        policy. UI gates this too but we double-check here as defense.
        """
        last = await self.repo.last_inbound_at(
            session, oficina_id=oficina_id, cliente_id=cliente_id
        )
        if not is_within_window(last):
            return False, None

        branded = with_branding(oficina_nome, body)
        sid = await self.whatsapp.send_template_async(
            to=cliente_telefone,
            template=branded,  # freeform — template name doubles as raw body
            variables=None,
            status_callback=self.status_callback_url,
        )
        await self.repo.create_outbound(
            session,
            oficina_id=oficina_id,
            cliente_id=cliente_id,
            body=branded,
            message_sid=sid,
            template_name=None,
        )
        return sid is not None, sid

    async def send_template(
        self,
        session: AsyncSession,
        *,
        oficina_id: UUID,
        oficina_nome: str,
        cliente_id: UUID,
        cliente_telefone: str,
        template: str,
        variables: dict | None = None,
        os_id: UUID | None = None,
    ) -> tuple[bool, str | None]:
        """Send an approved template. Allowed always (no 24h gate).

        Body is rendered first, then branded, then sent. Persisted in
        chat_messages with `template_name` set so the UI can show "via
        template: orçamento aprovado".
        """
        if template not in _MESSAGES:
            logger.warning("Unknown chat template %s", template)
            return False, None

        rendered = _render_body(template, variables)
        branded = with_branding(oficina_nome, rendered)
        sid = await self.whatsapp.send_template_async(
            to=cliente_telefone,
            template=branded,
            variables=None,
            status_callback=self.status_callback_url,
        )
        await self.repo.create_outbound(
            session,
            oficina_id=oficina_id,
            cliente_id=cliente_id,
            body=branded,
            message_sid=sid,
            template_name=template,
            os_id=os_id,
        )
        return sid is not None, sid
