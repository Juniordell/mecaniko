"""Transactional email backend.

Mirrors the storage abstraction (LocalStorage / S3Storage): two backends,
factory chooses based on env. In dev or when RESEND_API_KEY is unset,
LoggingEmailClient just logs the body to stdout — useful for the password
reset flow during local development since you can copy the link from the
log without setting up a domain.

In production, set RESEND_API_KEY (and optionally EMAIL_FROM, EMAIL_FROM_NAME)
to flip to ResendEmailClient, which sends real email via Resend's HTTP API.
Resend's free plan covers 3k emails/month — enough for the piloto.

The module is intentionally narrow (just `send_email`); we do not need
reply-handling or bounces yet.
"""

from __future__ import annotations

import logging
from abc import ABC, abstractmethod
from typing import Protocol

import httpx

logger = logging.getLogger(__name__)


class EmailClient(Protocol):
    """Anything that can dispatch a single transactional email."""

    def send(
        self,
        *,
        to: str,
        subject: str,
        html: str,
        text: str | None = None,
    ) -> None: ...


class LoggingEmailClient:
    """Dev/test stub — logs the email body, never sends.

    The reset-password flow logs the activation link via this stub when
    RESEND_API_KEY is missing, so a developer running locally can copy
    the URL from the terminal without setting up DNS.
    """

    def send(
        self,
        *,
        to: str,
        subject: str,
        html: str,
        text: str | None = None,
    ) -> None:
        body = text or html
        logger.warning(
            "[EmailLoggingStub] Would have emailed %s\n  subject=%s\n  body=%s",
            to,
            subject,
            body,
        )


class ResendEmailClient:
    """Production email via Resend (https://resend.com).

    Uses the HTTP API directly to avoid pulling in the official SDK
    (one less dependency). Synchronous httpx — sending is sub-second
    in our region.
    """

    _ENDPOINT = "https://api.resend.com/emails"

    def __init__(
        self,
        *,
        api_key: str,
        from_address: str,
        from_name: str | None = None,
    ) -> None:
        self.api_key = api_key
        self.from_value = (
            f"{from_name} <{from_address}>" if from_name else from_address
        )

    def send(
        self,
        *,
        to: str,
        subject: str,
        html: str,
        text: str | None = None,
    ) -> None:
        payload: dict = {
            "from": self.from_value,
            "to": [to],
            "subject": subject,
            "html": html,
        }
        if text:
            payload["text"] = text
        try:
            with httpx.Client(timeout=10.0) as client:
                resp = client.post(
                    self._ENDPOINT,
                    json=payload,
                    headers={"Authorization": f"Bearer {self.api_key}"},
                )
            if resp.status_code >= 400:
                logger.error(
                    "Resend send failed: status=%s body=%s",
                    resp.status_code,
                    resp.text[:500],
                )
                raise RuntimeError(
                    f"Resend rejected the email (status {resp.status_code})"
                )
        except httpx.HTTPError as exc:
            logger.error("Resend HTTP error", exc_info=True)
            raise RuntimeError("Falha ao enviar email") from exc


def make_email_client(settings) -> EmailClient:
    """Factory: real Resend if key + from set, else logging stub.

    In production, falling back to the logging stub silently breaks the
    reset-password flow (user sees "check your email" but no email
    arrives). Log loudly so Sentry / log aggregation catches it.
    """
    api_key = getattr(settings, "resend_api_key", None)
    from_address = getattr(settings, "email_from", None)
    if api_key and from_address:
        return ResendEmailClient(
            api_key=api_key,
            from_address=from_address,
            from_name=getattr(settings, "email_from_name", None),
        )
    if getattr(settings, "is_production", False):
        logger.error(
            "Email misconfigured in production: RESEND_API_KEY or EMAIL_FROM "
            "missing — password reset emails will NOT be sent. Falling back "
            "to logging stub."
        )
    return LoggingEmailClient()
