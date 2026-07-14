"""Shared rate limiter used by auth + chat endpoints.

slowapi backend = in-memory by default — fine for our current single-
worker Railway dyno. If we ever scale horizontally, swap the storage_uri
to redis://... and the same decorators keep working.

Client-IP resolution is security-sensitive: the whole point of the limiter
is to throttle a single origin, so the key must be an IP the *client* can't
forge. `X-Forwarded-For` is a client-supplied header — the proxy only
appends to it — so the LEFTMOST entry is fully attacker-controlled. Keying
on it (as this module used to) let an attacker mint a fresh bucket per
request with `X-Forwarded-For: <random>`, nullifying the brute-force
protection on /login and /forgot.

Instead we trust the last `TRUSTED_PROXY_HOPS` entries (the ones our own
infra appended) and take the client IP just before them. With Railway's
single proxy that's the rightmost entry. If Cloudflare is ever placed in
front, prefer `CF-Connecting-IP` (set below) which Cloudflare guarantees.
"""

from __future__ import annotations

from fastapi import Request
from slowapi import Limiter

# Number of reverse proxies between the public internet and this app that
# append to X-Forwarded-For. Railway adds exactly one. Bump this (and only
# this) if more trusted hops are added; never trust entries to the LEFT of
# what our own infra appended.
TRUSTED_PROXY_HOPS = 1


def _client_ip(request: Request) -> str:
    # Cloudflare, when fronting the API, sets this to the true client IP and
    # strips any client-supplied copy — trust it first if present.
    cf_ip = request.headers.get("cf-connecting-ip", "").strip()
    if cf_ip:
        return cf_ip

    fwd = request.headers.get("x-forwarded-for", "")
    if fwd:
        hops = [h.strip() for h in fwd.split(",") if h.strip()]
        if hops:
            # Take the entry our trusted proxy appended (rightmost - N + 1),
            # not the spoofable leftmost one. Clamp so a short/forged header
            # can't index past the list.
            idx = max(0, len(hops) - TRUSTED_PROXY_HOPS)
            return hops[idx]

    return request.client.host if request.client else "unknown"


limiter = Limiter(key_func=_client_ip, default_limits=[])
