"""Defensive HTTP response headers.

The API serves JSON (and `/uploads/` static images/audio), not HTML — so
CSP is mostly a no-op here. The headers below still matter because:

- HSTS forces every browser-driven call (e.g. WhatsApp link previews,
  email-embedded reset URLs hitting the API) onto HTTPS.
- X-Content-Type-Options stops type-sniffing on `/uploads/` (an attacker
  who uploads `foo.jpg` containing HTML can't get a browser to render it
  as a page).
- X-Frame-Options blocks any cross-origin embed of API responses in an
  iframe — the API isn't meant to be framed anywhere.
- Referrer-Policy keeps the reset-token URL from leaking via the
  Referer header when the user clicks an outbound link from /reset.

HSTS is only set in production — otherwise localhost runs over http and
the header pins the browser to https on a port that doesn't exist.
"""

from __future__ import annotations

from starlette.middleware.base import BaseHTTPMiddleware
from starlette.requests import Request
from starlette.responses import Response


class SecurityHeadersMiddleware(BaseHTTPMiddleware):
    def __init__(self, app, *, is_production: bool) -> None:
        super().__init__(app)
        self._is_production = is_production

    async def dispatch(self, request: Request, call_next) -> Response:
        response = await call_next(request)
        response.headers.setdefault("X-Content-Type-Options", "nosniff")
        response.headers.setdefault("X-Frame-Options", "DENY")
        response.headers.setdefault(
            "Referrer-Policy", "strict-origin-when-cross-origin"
        )
        response.headers.setdefault(
            "Permissions-Policy", "geolocation=(), microphone=(), camera=()"
        )
        if self._is_production:
            response.headers.setdefault(
                "Strict-Transport-Security",
                "max-age=31536000; includeSubDomains",
            )
        return response
