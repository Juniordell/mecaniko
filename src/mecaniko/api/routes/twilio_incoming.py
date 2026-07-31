"""POST /api/webhooks/twilio/incoming — customer-initiated WhatsApp messages.

Twilio fires this when a customer texts the Mecaniko number. We resolve
which (oficina, cliente) the message belongs to via phone number lookup
(see ChatRepository.resolve_inbound_routing) and persist a row.

Cold inbound (number doesn't match any cliente) → auto-reply asking the
customer to contact their workshop directly. No cliente record is created.
"""

from __future__ import annotations

import base64
import hashlib
import hmac
import logging

from fastapi import APIRouter, Depends, HTTPException, Request
from sqlalchemy.ext.asyncio import AsyncSession

from mecaniko.chat.repository import ChatRepository
from mecaniko.config import get_settings
from mecaniko.database import get_session
from mecaniko.notificacoes.service import notify_safe

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/api/webhooks/twilio", tags=["webhooks"])


def _expected_signature(auth_token: str, url: str, form: dict[str, str]) -> str:
    payload = url + "".join(f"{k}{form[k]}" for k in sorted(form.keys()))
    digest = hmac.new(auth_token.encode(), payload.encode(), hashlib.sha1).digest()
    return base64.b64encode(digest).decode()


def _normalize_telefone(raw: str) -> str:
    """Twilio sends `whatsapp:+5511999999999`. Strip channel prefix and
    keep E.164. Match what clientes.telefone tends to be stored as.
    """
    s = (raw or "").strip()
    if s.startswith("whatsapp:"):
        s = s[len("whatsapp:") :]
    return s


def _public_url(request: Request) -> str:
    """Reconstruct the URL Twilio actually called.

    Railway sits behind a TLS-terminating proxy. FastAPI sees the request
    as `http://...` even though the client called `https://...`. Twilio's
    HMAC signature uses the public URL — so we must rebuild with the
    X-Forwarded-Proto header to make the digest match.
    """
    proto = request.headers.get("x-forwarded-proto", request.url.scheme)
    return str(request.url.replace(scheme=proto))


@router.post("/incoming", status_code=204)
async def twilio_incoming(
    request: Request,
    session: AsyncSession = Depends(get_session),
):
    settings = get_settings()
    auth_token = settings.twilio_auth_token

    form = await request.form()
    form_dict = {k: str(v) for k, v in form.items()}

    if auth_token:
        signature = request.headers.get("X-Twilio-Signature", "")
        url = _public_url(request)
        expected = _expected_signature(auth_token, url, form_dict)
        if not hmac.compare_digest(signature, expected):
            logger.warning("Twilio incoming bad signature url=%s", url)
            raise HTTPException(status_code=403, detail="Invalid signature")
    elif settings.is_production:
        # Prod with no token = misconfiguration. Refuse rather than accept
        # an unauthenticated webhook that lets anyone forge inbound messages.
        logger.error("Twilio incoming misconfigured: TWILIO_AUTH_TOKEN missing in prod")
        raise HTTPException(status_code=500, detail="Webhook misconfigured")
    else:
        logger.warning("Twilio incoming with no auth token configured (dev)")

    from_raw = form_dict.get("From", "")
    body = (form_dict.get("Body") or "").strip()
    message_sid = form_dict.get("MessageSid") or form_dict.get("SmsSid")

    if not from_raw or not body or not message_sid:
        # Twilio sometimes pings with status-only updates that have empty
        # body. Skip silently — those come through the status webhook anyway.
        return

    telefone = _normalize_telefone(from_raw)

    repo = ChatRepository()
    routing = await repo.resolve_inbound_routing(session, telefone)
    if routing is None:
        # Cold inbound: number isn't in any cliente. Don't create one —
        # we don't know which oficina to attribute. Log + (later) auto-reply.
        logger.info("twilio incoming unrouted from=%s sid=%s", telefone, message_sid)
        return

    oficina_id, cliente_id = routing
    row = await repo.create_inbound(
        session,
        oficina_id=oficina_id,
        cliente_id=cliente_id,
        body=body,
        message_sid=message_sid,
    )
    if row is None:
        # Duplicate webhook for the same SID — Twilio retried. Already
        # have this message persisted.
        return

    await notify_safe(
        session,
        oficina_id,
        tipo="chat_recebido",
        titulo="Nova mensagem no WhatsApp",
        corpo=body[:200],
        href="/chat",
    )

    logger.info(
        "twilio incoming routed sid=%s oficina=%s cliente=%s",
        message_sid,
        oficina_id,
        cliente_id,
    )
