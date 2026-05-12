"""Shared rate limiter used by auth + chat endpoints.

slowapi backend = in-memory by default — fine for our current single-
worker Railway dyno. If we ever scale horizontally, swap the storage_uri
to redis://... and the same decorators keep working.

Key function pulls the client IP from X-Forwarded-For first because
Railway terminates TLS at a reverse proxy; without that, every request
appears to come from the proxy itself and the limit becomes a global cap.
"""

from __future__ import annotations

from fastapi import Request
from slowapi import Limiter


def _client_ip(request: Request) -> str:
    fwd = request.headers.get("x-forwarded-for", "")
    if fwd:
        # X-Forwarded-For: client, proxy1, proxy2 — first hop is the real client.
        return fwd.split(",")[0].strip()
    return request.client.host if request.client else "unknown"


limiter = Limiter(key_func=_client_ip, default_limits=[])
