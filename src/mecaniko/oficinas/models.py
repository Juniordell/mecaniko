from uuid import UUID

from pydantic import BaseModel, EmailStr, Field


class SignupRequest(BaseModel):
    nome: str = Field(..., min_length=2, max_length=100)
    email: EmailStr
    senha: str = Field(..., min_length=8)


class LoginRequest(BaseModel):
    email: EmailStr
    senha: str


class AuthResponse(BaseModel):
    api_key: str
    oficina_id: UUID
    nome: str


class OficinaMeResponse(BaseModel):
    oficina_id: UUID
    nome: str
    email: str
    pix_key: str | None
    cnpj: str | None


class PatchMeRequest(BaseModel):
    nome: str | None = Field(None, min_length=2, max_length=100)
    email: EmailStr | None = None
    pix_key: str | None = None
    cnpj: str | None = None
