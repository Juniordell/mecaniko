from datetime import datetime
from uuid import UUID

from pydantic import BaseModel


class Notificacao(BaseModel):
    id: UUID
    tipo: str
    titulo: str
    corpo: str | None = None
    href: str | None = None
    lida: bool
    criado_em: datetime


class NotificacoesResponse(BaseModel):
    itens: list[Notificacao]
    nao_lidas: int
