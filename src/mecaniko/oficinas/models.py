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
    nfse_provider: str | None
    inscricao_municipal: str | None
    municipio_codigo_ibge: str | None
    endereco: str | None
    cidade: str | None
    estado: str | None
    cep: str | None
    whatsapp_from: str | None


class PatchMeRequest(BaseModel):
    nome: str | None = Field(None, min_length=2, max_length=100)
    email: EmailStr | None = None
    pix_key: str | None = None
    cnpj: str | None = None
    nfse_provider: str | None = None
    inscricao_municipal: str | None = None
    municipio_codigo_ibge: str | None = None
    endereco: str | None = None
    cidade: str | None = None
    estado: str | None = Field(None, max_length=2)
    cep: str | None = None


class ChangePasswordRequest(BaseModel):
    senha_atual: str
    nova_senha: str = Field(..., min_length=8)


class TestWhatsAppRequest(BaseModel):
    telefone: str = Field(..., min_length=10, max_length=20)


class IntegrationsStatusResponse(BaseModel):
    whatsapp: dict
    nfse: dict
    pix: dict


class TestNFSeResponse(BaseModel):
    numero_protocolo: str
    pdf_url: str | None
    emitida_em: str
    sandbox: bool
