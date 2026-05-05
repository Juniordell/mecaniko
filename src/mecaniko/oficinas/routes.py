"""FastAPI router for Oficina auth endpoints."""

from uuid import uuid4

from fastapi import APIRouter, Depends, HTTPException
from passlib.context import CryptContext
from sqlalchemy.ext.asyncio import AsyncSession

from mecaniko.auth import Oficina, get_current_oficina
from mecaniko.config import get_settings
from mecaniko.oficinas.models import (
    AuthResponse,
    ChangePasswordRequest,
    IntegrationsStatusResponse,
    LoginRequest,
    OficinaMeResponse,
    PatchMeRequest,
    SignupRequest,
    TestWhatsAppRequest,
)
from mecaniko.oficinas.repository import OficinasRepository
from mecaniko.os.routes import get_session
from mecaniko.whatsapp import make_whatsapp_client

router = APIRouter(prefix="/api/auth")

_pwd_ctx = CryptContext(schemes=["bcrypt"], deprecated="auto")


def _me_response(row, settings=None) -> OficinaMeResponse:
    if settings is None:
        settings = get_settings()
    wpp = settings.twilio_whatsapp_from.replace("whatsapp:", "") if settings.twilio_whatsapp_from else None
    return OficinaMeResponse(
        oficina_id=row.id,
        nome=row.nome,
        email=row.email,
        pix_key=row.pix_key,
        cnpj=row.cnpj,
        nfse_provider=getattr(row, "nfse_provider", None),
        whatsapp_from=wpp,
    )


@router.post("/signup", response_model=AuthResponse, status_code=201)
async def signup(
    body: SignupRequest,
    session: AsyncSession = Depends(get_session),
):
    repo = OficinasRepository()
    existing = await repo.find_by_email(session, body.email.lower())
    if existing is not None:
        raise HTTPException(status_code=409, detail="Email already registered")
    senha_hash = _pwd_ctx.hash(body.senha)
    api_key = str(uuid4())
    row = await repo.create(
        session,
        id=uuid4(),
        nome=body.nome,
        email=body.email.lower(),
        senha_hash=senha_hash,
        api_key=api_key,
    )
    return AuthResponse(api_key=row.api_key, oficina_id=row.id, nome=row.nome)


@router.post("/login", response_model=AuthResponse)
async def login(
    body: LoginRequest,
    session: AsyncSession = Depends(get_session),
):
    repo = OficinasRepository()
    row = await repo.find_by_email(session, body.email.lower())
    if row is None:
        raise HTTPException(status_code=401, detail="Invalid credentials")
    if not _pwd_ctx.verify(body.senha, row.senha_hash):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    return AuthResponse(api_key=row.api_key, oficina_id=row.id, nome=row.nome)


@router.get("/me", response_model=OficinaMeResponse)
async def get_me(
    oficina: Oficina = Depends(get_current_oficina),
    session: AsyncSession = Depends(get_session),
):
    repo = OficinasRepository()
    row = await repo.find_by_id(session, oficina.id)
    if row is None:
        raise HTTPException(status_code=404, detail="Oficina not found")
    return _me_response(row)


@router.patch("/me", response_model=OficinaMeResponse)
async def patch_me(
    body: PatchMeRequest,
    oficina: Oficina = Depends(get_current_oficina),
    session: AsyncSession = Depends(get_session),
):
    repo = OficinasRepository()
    if body.email is not None:
        existing = await repo.find_by_email(session, body.email.lower())
        if existing is not None and existing.id != oficina.id:
            raise HTTPException(status_code=409, detail="Email already taken")
    fields = {k: v for k, v in body.model_dump(exclude_none=True).items()}
    row = await repo.update(session, oficina.id, **fields)
    return _me_response(row)


@router.post("/me/password", status_code=204)
async def change_password(
    body: ChangePasswordRequest,
    oficina: Oficina = Depends(get_current_oficina),
    session: AsyncSession = Depends(get_session),
):
    repo = OficinasRepository()
    row = await repo.find_by_id(session, oficina.id)
    if row is None:
        raise HTTPException(status_code=404, detail="Oficina not found")
    if not _pwd_ctx.verify(body.senha_atual, row.senha_hash):
        raise HTTPException(status_code=400, detail="Senha atual incorreta")
    await repo.update(session, oficina.id, senha_hash=_pwd_ctx.hash(body.nova_senha))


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
    wpp_from = settings.twilio_whatsapp_from.replace("whatsapp:", "") if settings.twilio_whatsapp_from else None
    wpp_sandbox = wpp_from == "+14155238886"
    return IntegrationsStatusResponse(
        whatsapp={
            "connected": bool(settings.twilio_account_sid),
            "from_number": wpp_from,
            "mode": "sandbox" if wpp_sandbox else "production" if wpp_from else "off",
        },
        nfse={
            "connected": bool(row.nfse_provider),
            "provider": row.nfse_provider,
            "cnpj": row.cnpj,
        },
        pix={
            "connected": bool(row.pix_key),
            "key": row.pix_key,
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
