"""FastAPI router for Oficina auth endpoints."""

import asyncio
from decimal import Decimal
from typing import cast
from uuid import uuid4

from fastapi import APIRouter, Depends, HTTPException, Request, UploadFile
from passlib.context import CryptContext
from sqlalchemy.ext.asyncio import AsyncSession

from mecaniko.auth import (
    CurrentUser,
    Oficina,
    get_current_oficina,
    get_current_user,
    hash_api_key,
)
from mecaniko.config import get_settings
from mecaniko.nfse import make_nfse_client
from mecaniko.oficinas.db import OficinasTable
from mecaniko.oficinas.models import (
    AuthResponse,
    ChangePasswordRequest,
    IntegrationsStatusResponse,
    LoginRequest,
    OficinaMeResponse,
    PatchMeRequest,
    SignupRequest,
    TestNFSeResponse,
    TestWhatsAppRequest,
)
from mecaniko.oficinas.repository import OficinasRepository
from mecaniko.os.routes import get_session
from mecaniko.rate_limit import limiter
from mecaniko.storage import make_storage
from mecaniko.usuarios.db import UsuariosTable
from mecaniko.usuarios.membership_repository import MembershipRepository
from mecaniko.usuarios.repository import UsuariosRepository
from mecaniko.whatsapp import make_whatsapp_client

router = APIRouter(prefix="/api/auth")

_pwd_ctx = CryptContext(schemes=["bcrypt"], deprecated="auto")

# Pre-computed bcrypt hash of an arbitrary string. We run verify() against
# this when the email isn't found so attackers can't distinguish
# "no such account" from "wrong password" by request latency.
_DUMMY_HASH = "$2b$12$CpJZx5ABjwQ.iVlYY8r1pemb2zE1tnpRpu3wzGRyZqfMz9aH8eYBe"


def _str_or_none(value) -> str | None:
    return value if isinstance(value, str) else None


def _me_response(row, settings=None, *, user=None) -> OficinaMeResponse:
    if settings is None:
        settings = get_settings()
    wpp = (
        settings.twilio_whatsapp_from.replace("whatsapp:", "")
        if settings.twilio_whatsapp_from
        else None
    )
    return OficinaMeResponse(
        oficina_id=row.id,
        nome=row.nome,
        email=row.email,
        pix_key=_str_or_none(row.pix_key),
        cnpj=_str_or_none(row.cnpj),
        nfse_provider=_str_or_none(getattr(row, "nfse_provider", None)),
        inscricao_municipal=_str_or_none(getattr(row, "inscricao_municipal", None)),
        municipio_codigo_ibge=_str_or_none(getattr(row, "municipio_codigo_ibge", None)),
        endereco=_str_or_none(getattr(row, "endereco", None)),
        cidade=_str_or_none(getattr(row, "cidade", None)),
        estado=_str_or_none(getattr(row, "estado", None)),
        cep=_str_or_none(getattr(row, "cep", None)),
        logo_url=_str_or_none(getattr(row, "logo_url", None)),
        horario_inicio=_str_or_none(getattr(row, "horario_inicio", None)),
        horario_fim=_str_or_none(getattr(row, "horario_fim", None)),
        dias_funcionamento=_str_or_none(getattr(row, "dias_funcionamento", None)),
        whatsapp_from=wpp,
        user_role=getattr(user, "role", "admin") if user else "admin",
        user_nome=getattr(user, "nome", None) if user else None,
        user_email=getattr(user, "email", None) if user else None,
    )


@router.post("/signup", response_model=AuthResponse, status_code=201)
@limiter.limit("5/minute")
async def signup(
    request: Request,
    body: SignupRequest,
    session: AsyncSession = Depends(get_session),
):
    repo = OficinasRepository()
    existing = await repo.find_by_email(session, body.email.lower())
    if existing is not None:
        raise HTTPException(status_code=409, detail="Email already registered")
    senha_hash = _pwd_ctx.hash(body.senha)
    # Issue the plaintext key to the client once; persist only its digest.
    api_key = str(uuid4())
    api_key_hash = hash_api_key(api_key)
    row = await repo.create(
        session,
        id=uuid4(),
        nome=body.nome,
        email=body.email.lower(),
        senha_hash=senha_hash,
        api_key=api_key_hash,
    )
    # Mirror the oficina credentials into usuarios so the new account can
    # invite teammates without an extra step.
    users_repo = UsuariosRepository()
    user_row = await users_repo.create(
        session,
        oficina_id=row.id,
        nome=body.nome,
        email=body.email.lower(),
        senha_hash=senha_hash,
        api_key=api_key_hash,
        role="admin",
    )
    # Create the membership too so X-Oficina-Id resolution works from day 1.
    await MembershipRepository().create(
        session,
        user_id=user_row.id,
        oficina_id=row.id,
        role="admin",
    )
    return AuthResponse(api_key=api_key, oficina_id=row.id, nome=row.nome)


@router.post("/login", response_model=AuthResponse)
@limiter.limit("10/minute")
async def login(
    request: Request,
    body: LoginRequest,
    session: AsyncSession = Depends(get_session),
):
    email = body.email.lower()
    users_repo = UsuariosRepository()
    user_row = await users_repo.find_by_email(session, email)

    # Decide which hash to verify against without branching the bcrypt
    # call itself. Every failure path (unknown email / inactive user /
    # wrong password) does exactly one verify, so latency leaks nothing.
    target_hash = _DUMMY_HASH
    candidate: tuple[str, object] | None = None

    if user_row is not None and user_row.ativo:
        target_hash = user_row.senha_hash
        candidate = ("user", user_row)
    elif user_row is None:
        # Legacy fallback for oficinas not yet backfilled into usuarios.
        repo = OficinasRepository()
        row = await repo.find_by_email(session, email)
        if row is not None:
            target_hash = row.senha_hash
            candidate = ("oficina", row)

    password_ok = _pwd_ctx.verify(body.senha, target_hash)

    if password_ok and candidate is not None:
        kind, obj = candidate
        # Keys are stored hashed, so login can't hand back an existing key —
        # it mints a fresh one, persists the digest, and returns the plaintext.
        # This rotates the credential on every login (single active session
        # per user: a login elsewhere invalidates the previous device).
        new_key = str(uuid4())
        new_hash = hash_api_key(new_key)
        if kind == "user":
            # candidate's second element is typed `object` (constant-time
            # login keeps the two row shapes in one tuple); the tag narrows it.
            usuario = cast(UsuariosTable, obj)
            old_hash = usuario.api_key
            usuario.api_key = new_hash
            of_repo = OficinasRepository()
            of_row = await of_repo.find_by_id(session, usuario.oficina_id)
            # Signup mirrors the key onto the oficina row (a legacy fallback
            # credential accepted by auth). Rotate it in lockstep — otherwise
            # the pre-rotation key would still authenticate via that path.
            if of_row is not None and of_row.api_key == old_hash:
                of_row.api_key = new_hash
            nome = of_row.nome if of_row is not None else usuario.nome
            await session.commit()
            return AuthResponse(
                api_key=new_key, oficina_id=usuario.oficina_id, nome=nome
            )
        oficina = cast(OficinasTable, obj)
        oficina.api_key = new_hash
        await session.commit()
        return AuthResponse(
            api_key=new_key, oficina_id=oficina.id, nome=oficina.nome
        )

    raise HTTPException(status_code=401, detail="Invalid credentials")


@router.get("/me", response_model=OficinaMeResponse)
async def get_me(
    user: CurrentUser = Depends(get_current_user),
    session: AsyncSession = Depends(get_session),
):
    repo = OficinasRepository()
    row = await repo.find_by_id(session, user.oficina_id)
    if row is None:
        raise HTTPException(status_code=404, detail="Oficina not found")
    return _me_response(row, user=user)


@router.patch("/me", response_model=OficinaMeResponse)
async def patch_me(
    body: PatchMeRequest,
    user: CurrentUser = Depends(get_current_user),
    session: AsyncSession = Depends(get_session),
):
    if not user.is_admin:
        raise HTTPException(
            status_code=403,
            detail="Apenas administradores podem editar dados da oficina",
        )
    repo = OficinasRepository()
    if body.email is not None:
        existing = await repo.find_by_email(session, body.email.lower())
        if existing is not None and existing.id != user.oficina_id:
            raise HTTPException(status_code=409, detail="Email already taken")
    fields = {k: v for k, v in body.model_dump(exclude_none=True).items()}
    row = await repo.update(session, user.oficina_id, **fields)
    return _me_response(row, user=user)


@router.post("/me/password", status_code=204)
async def change_password(
    body: ChangePasswordRequest,
    user: CurrentUser = Depends(get_current_user),
    session: AsyncSession = Depends(get_session),
):
    # login() authenticates against usuarios.senha_hash first (post-015), so a
    # password change MUST land on that same row — otherwise the new password
    # silently never applies and the old one keeps working. The password is a
    # per-user credential (not per-oficina), so resolve the usuarios row
    # globally. Only genuinely legacy, oficina-only accounts (no usuarios row)
    # fall back to the oficinas table.
    users_repo = UsuariosRepository()
    user_row = await users_repo.find_by_id_global(session, user.user_id)
    if user_row is not None:
        if not _pwd_ctx.verify(body.senha_atual, user_row.senha_hash):
            raise HTTPException(status_code=400, detail="Senha atual incorreta")
        await users_repo.update(
            session,
            user_row.id,
            user_row.oficina_id,
            senha_hash=_pwd_ctx.hash(body.nova_senha),
        )
        return

    repo = OficinasRepository()
    row = await repo.find_by_id(session, user.oficina_id)
    if row is None:
        raise HTTPException(status_code=404, detail="Oficina not found")
    if not _pwd_ctx.verify(body.senha_atual, row.senha_hash):
        raise HTTPException(status_code=400, detail="Senha atual incorreta")
    await repo.update(session, user.oficina_id, senha_hash=_pwd_ctx.hash(body.nova_senha))


_LOGO_MAX_BYTES = 1_000_000  # 1 MB
_LOGO_MIMES = {"image/png", "image/jpeg", "image/webp", "image/svg+xml"}


@router.post("/me/logo", response_model=OficinaMeResponse)
async def upload_logo(
    file: UploadFile,
    user: CurrentUser = Depends(get_current_user),
    session: AsyncSession = Depends(get_session),
):
    """Admin uploads the oficina's logo. Goes to whatever STORAGE_BACKEND
    is configured (LocalStorage in dev, S3Storage in prod). PDF + approval
    page render this URL when set.
    """
    if not user.is_admin:
        raise HTTPException(status_code=403, detail="Apenas administradores")

    content = await file.read()
    if len(content) > _LOGO_MAX_BYTES:
        raise HTTPException(
            status_code=413,
            detail=f"Arquivo grande demais. Máximo {_LOGO_MAX_BYTES // 1000} KB.",
        )
    if file.content_type and file.content_type not in _LOGO_MIMES:
        raise HTTPException(
            status_code=400,
            detail="Formato não suportado. Use PNG, JPG, WebP ou SVG.",
        )

    settings = get_settings()
    storage = make_storage(settings)
    # Use a stable name so re-upload overwrites instead of accumulating.
    extension = (file.filename or "").rsplit(".", 1)[-1].lower() or "png"
    if extension not in {"png", "jpg", "jpeg", "webp", "svg"}:
        extension = "png"
    url = storage.save(content, f"oficinas/{user.oficina_id}", f"logo.{extension}")

    repo = OficinasRepository()
    row = await repo.update(session, user.oficina_id, logo_url=url)
    return _me_response(row, user=user)


@router.delete("/me/logo", response_model=OficinaMeResponse)
async def delete_logo(
    user: CurrentUser = Depends(get_current_user),
    session: AsyncSession = Depends(get_session),
):
    if not user.is_admin:
        raise HTTPException(status_code=403, detail="Apenas administradores")
    repo = OficinasRepository()
    row = await repo.find_by_id(session, user.oficina_id)
    if row is None:
        raise HTTPException(status_code=404, detail="Oficina not found")
    if row.logo_url:
        # Best-effort delete in storage; ignore failures (file might be gone)
        make_storage(get_settings()).delete(row.logo_url)
    row = await repo.update(session, user.oficina_id, logo_url=None)
    return _me_response(row, user=user)


@router.get("/me/integrations", response_model=IntegrationsStatusResponse)
async def get_integrations_status(
    oficina: Oficina = Depends(get_current_oficina),
    session: AsyncSession = Depends(get_session),
):
    repo = OficinasRepository()
    row = await repo.find_by_id(session, oficina.id)
    if row is None:
        raise HTTPException(status_code=404, detail="Oficina not found")
    settings = get_settings()
    wpp_from = (
        settings.twilio_whatsapp_from.replace("whatsapp:", "")
        if settings.twilio_whatsapp_from
        else None
    )
    wpp_sandbox = wpp_from == "+14155238886"

    focus_active = bool(getattr(settings, "focus_nfe_token", None))
    focus_sandbox = bool(getattr(settings, "focus_nfe_sandbox", True))
    nfse_data_complete = all([row.cnpj, row.inscricao_municipal, row.municipio_codigo_ibge])
    if focus_active and nfse_data_complete:
        nfse_mode = "sandbox" if focus_sandbox else "production"
    elif nfse_data_complete:
        nfse_mode = "ready"
    else:
        nfse_mode = "pending"

    cotacao_enabled = bool(getattr(settings, "cotacao_llm_enabled", True))
    cotacao_key = bool(getattr(settings, "anthropic_api_key", None))
    return IntegrationsStatusResponse(
        whatsapp={
            "connected": bool(settings.twilio_account_sid),
            "from_number": wpp_from,
            "mode": "sandbox" if wpp_sandbox else "production" if wpp_from else "off",
        },
        nfse={
            "connected": focus_active and nfse_data_complete,
            "provider": "focus_nfe" if focus_active else row.nfse_provider,
            "cnpj": row.cnpj,
            "inscricao_municipal": row.inscricao_municipal,
            "municipio_codigo_ibge": row.municipio_codigo_ibge,
            "mode": nfse_mode,
        },
        pix={
            "connected": bool(row.pix_key),
            "key": row.pix_key,
        },
        cotacao={
            # `connected` means the real LLM client will be used. When False
            # the stub returns 3 hardcoded rows and workshops can't actually
            # buy parts — surface this in Configurações so admins notice.
            "connected": cotacao_enabled and cotacao_key,
            "enabled": cotacao_enabled,
            "has_key": cotacao_key,
            "mode": (
                "live" if (cotacao_enabled and cotacao_key)
                else "stub"
            ),
        },
    )


@router.post("/me/whatsapp/test", status_code=200)
async def test_whatsapp(
    body: TestWhatsAppRequest,
    oficina: Oficina = Depends(get_current_oficina),
):
    settings = get_settings()
    if not settings.twilio_account_sid:
        raise HTTPException(
            status_code=400,
            detail="WhatsApp não está configurado. Configure as credenciais Twilio no Railway.",
        )
    telefone = body.telefone.strip()
    digits = "".join(c for c in telefone if c.isdigit() or c == "+")
    if not digits.startswith("+"):
        digits = f"+55{digits.lstrip('0')}"
    client = make_whatsapp_client(settings)
    message = (
        f"🔧 Teste do Mecaniko!\n\n"
        f"Olá! Esta é uma mensagem de teste enviada da plataforma Mecaniko "
        f"({oficina.nome}). Sua integração WhatsApp está funcionando."
    )
    try:
        await client.send_template_async(digits, message)
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Falha ao enviar: {exc}") from exc
    return {"status": "sent", "telefone": digits}


@router.post("/me/nfse/test", response_model=TestNFSeResponse)
async def test_nfse(
    oficina: Oficina = Depends(get_current_oficina),
    session: AsyncSession = Depends(get_session),
):
    """Emit a R$ 1,00 homologação NFS-e against the merchant itself.

    Only works once FOCUS_NFE_TOKEN is set on the platform — until then,
    returns 400 so the UI can show a clear "aguardando ativação" state.
    """
    settings = get_settings()
    if not getattr(settings, "focus_nfe_token", None):
        raise HTTPException(
            status_code=400,
            detail=(
                "Focus NFe ainda não foi ativado. Configure FOCUS_NFE_TOKEN "
                "no Railway quando contratar o trial."
            ),
        )
    repo = OficinasRepository()
    row = await repo.find_by_id(session, oficina.id)
    if row is None:
        raise HTTPException(status_code=404, detail="Oficina not found")
    if not row.cnpj:
        raise HTTPException(
            status_code=400,
            detail="Cadastre o CNPJ na aba Fiscal antes de testar NFSe.",
        )
    if not row.inscricao_municipal or not row.municipio_codigo_ibge:
        raise HTTPException(
            status_code=400,
            detail=(
                "Cadastre Inscrição Municipal e código IBGE do município "
                "na aba Fiscal antes de testar NFSe."
            ),
        )

    client = make_nfse_client(settings)
    # emitir() is synchronous and polls with time.sleep — run it off the event
    # loop so this admin test doesn't block the worker for other requests.
    try:
        result = await asyncio.to_thread(
            client.emitir,  # type: ignore[call-arg]
            os_numero="TEST-001",
            cnpj_prestador=row.cnpj,
            valor=Decimal("1.00"),
            descricao="Teste de integração Mecaniko x Focus NFe (homologação).",
            tomador_nome=row.nome,
            tomador_doc=row.cnpj,
            inscricao_municipal=row.inscricao_municipal,
            municipio_codigo_ibge=row.municipio_codigo_ibge,
        )
    except TypeError:
        result = await asyncio.to_thread(
            client.emitir,
            os_numero="TEST-001",
            cnpj_prestador=row.cnpj,
            valor=Decimal("1.00"),
            descricao="Teste de integração Mecaniko x Focus NFe (homologação).",
            tomador_nome=row.nome,
            tomador_doc=row.cnpj,
        )
    except Exception as exc:
        raise HTTPException(
            status_code=500, detail=f"Falha ao emitir NFSe de teste: {exc}"
        ) from exc

    return TestNFSeResponse(
        numero_protocolo=result.numero_protocolo,
        pdf_url=result.pdf_url,
        emitida_em=result.emitida_em.isoformat(),
        sandbox=bool(getattr(settings, "focus_nfe_sandbox", True)),
    )
