"""POST /api/auth/forgot + /api/auth/reset.

Both endpoints are public (no Bearer required) but defensively designed:
- /forgot returns 204 always — never reveals whether the email exists.
- /reset returns 400 on invalid/expired token, 204 on success.
- Tokens are single-use, 1h TTL, SHA-256-hashed at rest.
"""

import hashlib
import logging

from fastapi import APIRouter, Depends, HTTPException, Request
from passlib.context import CryptContext
from pydantic import BaseModel, EmailStr, Field
from sqlalchemy.ext.asyncio import AsyncSession

from mecaniko.audit.service import log_audit
from mecaniko.auth_reset.repository import PasswordResetRepository
from mecaniko.config import get_settings
from mecaniko.database import get_session
from mecaniko.email import make_email_client
from mecaniko.rate_limit import limiter
from mecaniko.usuarios.repository import UsuariosRepository

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/api/auth", tags=["auth-reset"])
_pwd_ctx = CryptContext(schemes=["bcrypt"], deprecated="auto")


def _email_fingerprint(email: str) -> str:
    """SHA-256 prefix of the lowercased email — lets us correlate abuse
    patterns in logs without storing PII."""
    return hashlib.sha256(email.strip().lower().encode()).hexdigest()[:12]


class ForgotRequest(BaseModel):
    email: EmailStr


class ResetRequest(BaseModel):
    token: str = Field(..., min_length=8, max_length=72)
    nova_senha: str = Field(..., min_length=6, max_length=72)


def _email_html(reset_link: str) -> str:
    return f"""\
<div style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Inter,sans-serif;
            max-width:480px;margin:0 auto;padding:24px;color:#1C1F23;">
  <h1 style="font-size:20px;font-weight:650;letter-spacing:-0.018em;margin:0 0 12px;">
    Redefinir sua senha
  </h1>
  <p style="font-size:14px;line-height:1.5;color:#4A5159;margin:0 0 20px;">
    Recebemos um pedido para redefinir a senha da sua conta no Mecaniko.
    Clique no botão abaixo para escolher uma nova senha. O link expira em 1 hora.
  </p>
  <p style="margin:0 0 20px;">
    <a href="{reset_link}"
       style="display:inline-block;padding:10px 20px;background:#1C1F23;color:#fff;
              font-size:14px;font-weight:600;text-decoration:none;border-radius:6px;">
      Redefinir senha
    </a>
  </p>
  <p style="font-size:12px;color:#6B7280;margin:0 0 8px;">
    Não foi você? Pode ignorar este email; sua senha continua a mesma.
  </p>
  <p style="font-size:11px;color:#9AA0A6;margin:24px 0 0;
            border-top:1px solid #E6E4DE;padding-top:12px;">
    Mecaniko — sistema de gestão para oficinas mecânicas
  </p>
</div>
"""


def _email_text(reset_link: str) -> str:
    return (
        "Redefinir sua senha — Mecaniko\n\n"
        "Recebemos um pedido para redefinir a senha da sua conta. "
        "Acesse o link abaixo para escolher uma nova senha (válido por 1 hora):\n\n"
        f"{reset_link}\n\n"
        "Se não foi você, ignore este email — sua senha continua a mesma.\n"
    )


@router.post("/forgot", status_code=204)
@limiter.limit("3/minute")
async def forgot_password(
    request: Request,
    body: ForgotRequest,
    session: AsyncSession = Depends(get_session),
):
    """Send reset link if the email exists. Always returns 204 to avoid
    leaking which addresses are registered.
    """
    settings = get_settings()
    users_repo = UsuariosRepository()
    user = await users_repo.find_by_email(session, body.email.lower())

    if user is None:
        # No-op. Log a fingerprint (not the email) so repeated probes
        # correlate without spilling PII into the log aggregator.
        logger.info(
            "password_reset.requested.unknown email_fp=%s",
            _email_fingerprint(body.email),
        )
        return

    if not user.ativo:
        logger.info("password_reset.requested.inactive user_id=%s", user.id)
        return

    reset_repo = PasswordResetRepository()
    plaintext, _row = await reset_repo.create_for_user(session, user.id)

    frontend_base = settings.canonical_frontend_url.rstrip("/")
    reset_link = f"{frontend_base}/reset/{plaintext}"

    email_client = make_email_client(settings)
    try:
        email_client.send(
            to=user.email,
            subject="Redefinir senha — Mecaniko",
            html=_email_html(reset_link),
            text=_email_text(reset_link),
        )
    except Exception:
        # Don't leak the failure to the caller; it would also signal that
        # the email exists. Log for ops.
        logger.exception("password_reset send failed user_id=%s", user.id)
        return

    await log_audit(
        session,
        oficina_id=user.oficina_id,
        user_id=user.id,
        user_email=user.email,
        user_role=user.role,
        action="password.reset_requested",
        target_type="user",
        target_id=str(user.id),
    )
    await session.commit()


@router.post("/reset", status_code=204)
@limiter.limit("10/minute")
async def reset_password(
    request: Request,
    body: ResetRequest,
    session: AsyncSession = Depends(get_session),
):
    """Validate token + change password. Returns 400 if token invalid/expired."""
    reset_repo = PasswordResetRepository()
    token_row = await reset_repo.find_active_by_token(session, body.token)
    if token_row is None:
        raise HTTPException(
            status_code=400,
            detail="Link inválido ou expirado. Peça um novo na tela de login.",
        )

    users_repo = UsuariosRepository()
    user = await users_repo.find_by_id_global(session, token_row.user_id)
    if user is None or not user.ativo:
        raise HTTPException(status_code=400, detail="Conta não disponível")

    new_hash = _pwd_ctx.hash(body.nova_senha)
    user.senha_hash = new_hash
    await session.commit()

    await reset_repo.mark_used(session, token_row)

    await log_audit(
        session,
        oficina_id=user.oficina_id,
        user_id=user.id,
        user_email=user.email,
        user_role=user.role,
        action="password.reset_used",
        target_type="user",
        target_id=str(user.id),
    )
    await session.commit()
