"""WhatsApp clients: logging stub and Twilio production implementation."""

import logging
import time

import httpx

from mecaniko.config import Settings

logger = logging.getLogger(__name__)

TWILIO_API_URL = "https://api.twilio.com/2010-04-01/Accounts/{sid}/Messages.json"

# Human-readable Portuguese messages for each template.
# Variables are substituted using {1}, {2}, {3} keys from build_vars().
_MESSAGES: dict[str, str] = {
    "os_chegada_confirmada": (
        "Olá! Confirmamos a chegada do {2} na {1}. "
        "Em breve iniciaremos o diagnóstico. 🔧"
    ),
    "os_aprovacao_link": (
        "Seu orçamento do {1} está pronto: {2}.\n\n"
        "Acesse o link para aprovar item por item:\n{3}"
    ),
    "os_aprovacao_confirmada": (
        "Orçamento aprovado! ✅ Vamos iniciar o serviço no {1}. "
        "Total aprovado: {2}."
    ),
    "os_diagnostico_iniciado": (
        "Serviço iniciado no {1} pelo mecânico {2}. "
        "Avisaremos quando concluído. 🔧"
    ),
    "os_veiculo_pronto": (
        "Seu {1} está pronto! 🎉 Total: {2}. "
        "Pode buscar quando quiser."
    ),
    "os_pagamento_confirmado": (
        "Pagamento de {1} confirmado. ✅ "
        "Obrigado pela confiança! Até a próxima."
    ),
    "os_lembrete_revisao": (
        "Olá! Já faz {2} dias desde a última visita do seu {1}. "
        "Que tal agendar uma revisão preventiva? 🔧"
    ),
    "os_pix_cobranca": (
        "Cobrança do {1}: {2}.\n\n"
        "Pix copia e cola:\n{3}"
    ),
}


def _render_body(template: str, variables: dict | None) -> str:
    text = _MESSAGES.get(template, template)
    if variables:
        for key, val in variables.items():
            text = text.replace(f"{{{key}}}", str(val))
    return text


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
            "Body": _render_body(template, variables),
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
