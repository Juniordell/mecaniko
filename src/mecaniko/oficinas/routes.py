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
    LoginRequest,
    OficinaMeResponse,
    PatchMeRequest,
    SignupRequest,
)
from mecaniko.oficinas.repository import OficinasRepository
from mecaniko.os.routes import get_session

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
