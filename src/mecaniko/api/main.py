"""
FastAPI app — bridge between the Python agent and any frontend.

Set app.state.agent during lifespan to enable the /chat endpoint.

Usage:
    uv run uvicorn src.mecaniko.api.main:app --reload --port 8000
"""

import logging
from contextlib import asynccontextmanager
from pathlib import Path

import sentry_sdk
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from sentry_sdk.integrations.fastapi import FastApiIntegration
from sentry_sdk.integrations.sqlalchemy import SqlalchemyIntegration
from slowapi import _rate_limit_exceeded_handler
from slowapi.errors import RateLimitExceeded
from slowapi.middleware import SlowAPIMiddleware

from mecaniko.agenda.routes import router as agenda_router
from mecaniko.api.routes.health import router as health_router
from mecaniko.api.routes.twilio_incoming import router as twilio_incoming_router
from mecaniko.api.routes.twilio_webhook import router as twilio_webhook_router
from mecaniko.api.max_body_size import MaxBodySizeMiddleware
from mecaniko.api.security_headers import SecurityHeadersMiddleware
from mecaniko.audit.routes import router as audit_router
from mecaniko.auth_reset.routes import router as auth_reset_router
from mecaniko.chat.routes import router as chat_router
from mecaniko.clientes.routes import router as clientes_router
from mecaniko.config import get_settings
from mecaniko.dashboard.routes import router as dashboard_router
from mecaniko.database import get_engine, init_db
from mecaniko.despesas.routes import router as despesas_router
from mecaniko.estoque.routes import router as estoque_router
from mecaniko.fornecedores.routes import router as fornecedores_router
from mecaniko.mecanicos.routes import router as mecanicos_router
from mecaniko.oficinas.routes import router as auth_router
from mecaniko.notificacoes.routes import router as notificacoes_router
from mecaniko.onboarding.routes import router as onboarding_router
from mecaniko.os.routes import router as os_router
from mecaniko.rate_limit import limiter
from mecaniko.scheduler import make_scheduler
from mecaniko.usuarios.membership_routes import router as memberships_router
from mecaniko.usuarios.routes import router as usuarios_router

logger = logging.getLogger(__name__)

_settings = get_settings()
if _settings.sentry_dsn:
    sentry_sdk.init(
        dsn=_settings.sentry_dsn,
        integrations=[FastApiIntegration(), SqlalchemyIntegration()],
        traces_sample_rate=0.1,
        environment=_settings.environment,
        send_default_pii=False,
    )


@asynccontextmanager
async def lifespan(app: FastAPI):
    settings = get_settings()
    engine = get_engine(settings.database_url)
    await init_db(engine)
    app.state.engine = engine
    app.state.agent = None
    scheduler = make_scheduler(settings, engine)
    scheduler.start()
    logger.info("API started")
    yield
    scheduler.shutdown()
    await engine.dispose()
    logger.info("API shutting down")


# Interactive docs enumerate every endpoint (incl. admin/audit) to anyone.
# Keep them in dev/staging for convenience; close them in production.
_docs_enabled = not _settings.is_production
app = FastAPI(
    title="Mecaniko API",
    version="0.1.0",
    lifespan=lifespan,
    docs_url="/docs" if _docs_enabled else None,
    redoc_url="/redoc" if _docs_enabled else None,
    openapi_url="/openapi.json" if _docs_enabled else None,
)

app.state.limiter = limiter
# slowapi's handler is typed (Request, RateLimitExceeded) -> Response, narrower
# than Starlette's (Request, Exception) handler type; safe since Starlette only
# dispatches it for the registered exception. type: ignore keeps mypy green.
app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)  # type: ignore[arg-type]
app.add_middleware(SlowAPIMiddleware)
app.add_middleware(SecurityHeadersMiddleware, is_production=_settings.is_production)
# Reject oversized bodies before Starlette parses/spools them (DoS backstop).
app.add_middleware(MaxBodySizeMiddleware)

app.add_middleware(
    CORSMiddleware,
    allow_origins=_settings.allowed_origins,  # set FRONTEND_URL env var (comma-separated)
    allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE"],
    # Explicit allowlist beats "*" — preflight only succeeds for the headers
    # the SPA actually sends. Add new ones here when introducing them.
    allow_headers=[
        "Authorization",
        "Content-Type",
        "X-Oficina-Id",
        "X-Twilio-Signature",
    ],
)

app.include_router(chat_router)
app.include_router(health_router)
app.include_router(auth_router)
app.include_router(clientes_router)
app.include_router(os_router)
app.include_router(dashboard_router)
app.include_router(despesas_router)
app.include_router(estoque_router)
app.include_router(agenda_router)
app.include_router(mecanicos_router)
app.include_router(fornecedores_router)
app.include_router(usuarios_router)
app.include_router(memberships_router)
app.include_router(audit_router)
app.include_router(auth_reset_router)
app.include_router(twilio_webhook_router)
app.include_router(twilio_incoming_router)
app.include_router(onboarding_router)
app.include_router(notificacoes_router)

_storage_dir = Path(_settings.storage_path)
_storage_dir.mkdir(parents=True, exist_ok=True)
app.mount("/uploads", StaticFiles(directory=str(_storage_dir)), name="uploads")
