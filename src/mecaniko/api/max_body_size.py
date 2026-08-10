"""ASGI middleware that caps the request body size.

Why this exists at the ASGI layer and not in the route handler: Starlette
parses (and spools to a temp file) the entire multipart body *before* the
endpoint function runs. So a per-endpoint `len(await file.read()) > MAX`
check fires too late — the multi-gigabyte body has already been received
and written to disk, which is exactly the memory/disk-exhaustion DoS we're
trying to stop. Rejecting here, before the body is consumed, is the only
place that actually bounds the damage.

The per-endpoint checks in os/routes.py stay — they enforce the *specific*
limits (10 MB photo, 25 MB audio) and return friendly messages. This global
cap is the coarse backstop that stops abuse before parsing.
"""

from __future__ import annotations

from starlette.types import ASGIApp, Message, Receive, Scope, Send

# Generous global ceiling: the largest legitimate upload is the 25 MB voice
# note, plus multipart framing overhead. Anything past this is abuse.
MAX_BODY_BYTES = 30_000_000


class MaxBodySizeMiddleware:
    def __init__(self, app: ASGIApp, *, max_body_bytes: int = MAX_BODY_BYTES) -> None:
        self.app = app
        self.max_body_bytes = max_body_bytes

    async def __call__(self, scope: Scope, receive: Receive, send: Send) -> None:
        if scope["type"] != "http":
            await self.app(scope, receive, send)
            return

        # Fast path: trust a declared Content-Length and reject before we read
        # a single byte of the body.
        for name, value in scope.get("headers", []):
            if name == b"content-length":
                try:
                    if int(value) > self.max_body_bytes:
                        await self._reject(send)
                        return
                except ValueError:
                    pass
                break

        # Slow path: no (or lying) Content-Length — count bytes as they stream
        # and abort once the cap is crossed. Returning http.disconnect makes
        # the downstream body parser stop reading and raise ClientDisconnect,
        # so we never buffer an unbounded body even without a Content-Length.
        received = 0

        async def guarded_receive() -> Message:
            nonlocal received
            message = await receive()
            if message["type"] == "http.request":
                received += len(message.get("body", b""))
                if received > self.max_body_bytes:
                    return {"type": "http.disconnect"}
            return message

        await self.app(scope, guarded_receive, send)

    @staticmethod
    async def _reject(send: Send) -> None:
        await send(
            {
                "type": "http.response.start",
                "status": 413,
                "headers": [(b"content-type", b"application/json")],
            }
        )
        await send(
            {
                "type": "http.response.body",
                "body": b'{"detail":"Request body too large"}',
            }
        )
