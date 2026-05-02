"""WhatsApp clients: logging stub and Twilio production implementation."""

import logging
import time

import httpx

from mecaniko.config import Settings

logger = logging.getLogger(__name__)

TWILIO_API_URL = "https://api.twilio.com/2010-04-01/Accounts/{sid}/Messages.json"


class LoggingWhatsAppClient:
    def send_template(self, to: str, template: str, variables: dict | None = None) -> None:
        logger.info(
            "whatsapp.send_template to=%s template=%s vars=%s", to, template, variables or {}
        )


class TwilioWhatsAppClient:
    def __init__(self, account_sid: str, auth_token: str, from_number: str) -> None:
        self._sid = account_sid
        self._token = auth_token
        self._from = from_number

    def send_template(self, to: str, template: str, variables: dict | None = None) -> None:
        url = TWILIO_API_URL.format(sid=self._sid)
        to_wa = to if to.startswith("whatsapp:") else f"whatsapp:{to}"
        payload = {
            "From": self._from,
            "To": to_wa,
            "Body": f"{template}:{variables or {}}",
        }
        last_exc: Exception | None = None
        delays = [1, 2, 4]
        for attempt in range(3):
            try:
                with httpx.Client() as client:
                    resp = client.post(
                        url,
                        data=payload,
                        auth=(self._sid, self._token),
                        timeout=10,
                    )
                if resp.is_success:
                    return
                last_exc = Exception(f"HTTP {resp.status_code}: {resp.text[:200]}")
            except Exception as exc:
                last_exc = exc
            if attempt < 2:
                time.sleep(delays[attempt])
        logger.error(
            "whatsapp.send_template failed after 3 attempts to=%s template=%s reason=%s",
            to,
            template,
            last_exc,
        )


# Keep backward-compat alias
WhatsAppClient = LoggingWhatsAppClient


def make_whatsapp_client(settings: Settings) -> LoggingWhatsAppClient | TwilioWhatsAppClient:
    if settings.twilio_account_sid:
        return TwilioWhatsAppClient(
            account_sid=settings.twilio_account_sid,
            auth_token=settings.twilio_auth_token or "",
            from_number=settings.twilio_whatsapp_from,
        )
    return LoggingWhatsAppClient()
