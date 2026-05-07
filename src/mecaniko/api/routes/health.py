"""Health check endpoint — DB ping + uptime, surfaced to frontend topbar."""

import time
from datetime import datetime, timezone

from fastapi import APIRouter, Depends
from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from mecaniko.database import get_session

router = APIRouter()

_BOOT_TIME = time.monotonic()


@router.get("/health")
async def health(session: AsyncSession = Depends(get_session)) -> dict:
    """Return API health + DB reachability. Frontend uses this to show
    connection state in the topbar."""
    db_ok = False
    db_latency_ms: float | None = None
    try:
        t0 = time.perf_counter()
        await session.execute(text("SELECT 1"))
        db_latency_ms = round((time.perf_counter() - t0) * 1000, 1)
        db_ok = True
    except Exception:
        db_ok = False

    return {
        "status": "ok" if db_ok else "degraded",
        "version": "0.1.0",
        "db": {"ok": db_ok, "latency_ms": db_latency_ms},
        "uptime_seconds": int(time.monotonic() - _BOOT_TIME),
        "now": datetime.now(timezone.utc).isoformat(),
    }
