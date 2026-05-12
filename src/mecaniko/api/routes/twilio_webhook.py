"""POST /api/webhooks/twilio/status — Twilio status callbacks for WhatsApp.

Twilio fires this URL with form-encoded data each time a message changes
state: queued → sent → delivered → read (if read receipts on) → or
failed/undelivered.

We require X-Twilio-Signature on every request — without it, anyone with
the URL could spam fake delivery updates and corrupt the funnel data.
The signature is HMAC-SHA1(token, fullURL + sorted-form-params), base64.
"""

import base64
import hashlib
import hmac
import logging

from fastapi import APIRouter, Depends, HTTPException, Request
from sqlalchemy.ext.asyncio import AsyncSession

from mecaniko.config import get_settings
from mecaniko.database import get_session
from mecaniko.os.repository import OSRepository

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/api/webhooks/twilio", tags=["webhooks"])

# Statuses Twilio sends for WhatsApp. We persist all of them; UI maps them
# to icons. Ignore unknowns silently — Twilio occasionally adds new states.
_KNOWN = {"queued", "sent", "delivered", "read", "failed", "undelivered"}


def _expected_signature(auth_token: str, url: str, form: dict[str, str]) -> str:
    """Mirror Twilio's signature recipe.

    Algorithm: take the full request URL, append each form key+value
    sorted alphabetically by key (no separators), HMAC-SHA1 with the
    auth token as the secret, base64-encode.
    """
    payload = url + "".join(f"{k}{form[k]}" for k in sorted(form.keys()))
    digest = hmac.new(auth_token.encode(), payload.encode(), hashlib.sha1).digest()
    return base64.b64encode(digest).decode()


@router.post("/status", status_code=204)
async def twilio_status(
    request: Request,
    session: AsyncSession = Depends(get_session),
):
    settings = get_settings()
    auth_token = settings.twilio_auth_token
    if not auth_token:
        # No token = we can't verify signatures. In prod this is a hard
        # misconfiguration (webhook becomes open relay for fake delivery
        # updates). In dev we noisily warn and continue so local testing
        # against the sandbox keeps working.
        if settings.is_production:
            logger.error("Twilio webhook misconfigured: TWILIO_AUTH_TOKEN missing in prod")
            raise HTTPException(status_code=500, detail="Webhook misconfigured")
        logger.warning("Twilio webhook hit but no auth token configured (dev)")

    form = await request.form()
    form_dict = {k: str(v) for k, v in form.items()}

    if auth_token:
        signature = request.headers.get("X-Twilio-Signature", "")
        # Twilio signs against the URL it called — must match exactly,
        # including query string. Railway sits behind a TLS-terminating
        # proxy that strips https, so we rebuild with X-Forwarded-Proto.
        proto = request.headers.get("x-forwarded-proto", request.url.scheme)
        url = str(request.url.replace(scheme=proto))
        expected = _expected_signature(auth_token, url, form_dict)
        if not hmac.compare_digest(signature, expected):
            logger.warning("Twilio webhook bad signature url=%s", url)
            raise HTTPException(status_code=403, detail="Invalid signature")

    sid = form_dict.get("MessageSid") or form_dict.get("SmsSid")
    status = (form_dict.get("MessageStatus") or "").lower()

    if not sid or status not in _KNOWN:
        # Common case: Twilio occasionally sends informational pings
        # (e.g. "accepted") that we don't model. Just acknowledge.
        return

    repo = OSRepository()
    row = await repo.set_whatsapp_status(session, message_sid=sid, status=status)
    if row is None:
        # Could be a non-OS message (pedido peça, lembrete) — fine to skip.
        logger.info("twilio status sid=%s status=%s — no matching OS", sid, status)
