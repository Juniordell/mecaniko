"""Chat routes — inbox + thread + send/read.

All admin/gerente/recepção/mecânico of the oficina see all chats. No
per-user partitioning yet (no "this conversation belongs to user X").
"""

from __future__ import annotations

from datetime import datetime
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Request
from pydantic import BaseModel, Field
from sqlalchemy.ext.asyncio import AsyncSession

from mecaniko.audit.service import log_audit
from mecaniko.auth import CurrentUser, Oficina, get_current_oficina, get_current_user
from mecaniko.chat.repository import ChatRepository, is_within_window
from mecaniko.chat.service import ChatService
from mecaniko.clientes.db import ClienteTable
from mecaniko.clientes.repository import ClienteRepository
from mecaniko.config import get_settings
from mecaniko.database import get_session
from mecaniko.rate_limit import limiter
from mecaniko.whatsapp import _MESSAGES, make_whatsapp_client

router = APIRouter(prefix="/api/chat", tags=["chat"])


# ─────────────────────────────────────────────────────────────────────
# Models
# ─────────────────────────────────────────────────────────────────────


class InboxEntry(BaseModel):
    cliente_id: UUID
    cliente_nome: str
    cliente_telefone: str
    last_message_body: str
    last_message_direction: str
    last_message_at: datetime
    unread_count: int


class ChatMessageResponse(BaseModel):
    id: UUID
    direction: str
    body: str
    status: str | None
    status_at: datetime | None
    template_name: str | None
    os_id: UUID | None
    sent_at: datetime
    read_by_at: datetime | None


class ThreadResponse(BaseModel):
    cliente_id: UUID
    cliente_nome: str
    cliente_telefone: str
    messages: list[ChatMessageResponse]
    within_window: bool  # True = freeform send allowed (cliente replied in last 24h)
    last_inbound_at: datetime | None


class SendMessageRequest(BaseModel):
    body: str = Field(..., min_length=1, max_length=4000)


class SendTemplateRequest(BaseModel):
    template: str = Field(..., min_length=2, max_length=60)
    variables: dict[str, str] | None = None
    os_id: UUID | None = None


# ─────────────────────────────────────────────────────────────────────
# Helpers
# ─────────────────────────────────────────────────────────────────────


def _service() -> ChatService:
    settings = get_settings()
    backend_base = settings.base_url.rstrip("/")
    return ChatService(
        whatsapp=make_whatsapp_client(settings),
        repo=ChatRepository(),
        status_callback_url=f"{backend_base}/api/webhooks/twilio/status",
    )


async def _load_cliente(
    session: AsyncSession, oficina_id: UUID, cliente_id: UUID
) -> ClienteTable:
    repo = ClienteRepository()
    cli = await repo.find_by_id(session, cliente_id)
    if cli is None or str(cli.oficina_id) != str(oficina_id):
        raise HTTPException(status_code=404, detail="Cliente não encontrado")
    return cli


# ─────────────────────────────────────────────────────────────────────
# Routes
# ─────────────────────────────────────────────────────────────────────


@router.get("/inbox", response_model=list[InboxEntry])
async def get_inbox(
    oficina: Oficina = Depends(get_current_oficina),
    session: AsyncSession = Depends(get_session),
):
    repo = ChatRepository()
    items = await repo.list_inbox(session, oficina.id, limit=100)
    return [InboxEntry(**i) for i in items]


@router.get("/unread-count")
async def get_unread_count(
    oficina: Oficina = Depends(get_current_oficina),
    session: AsyncSession = Depends(get_session),
):
    repo = ChatRepository()
    total = await repo.count_unread(session, oficina.id)
    return {"total": total}


@router.get("/{cliente_id}", response_model=ThreadResponse)
async def get_thread(
    cliente_id: UUID,
    oficina: Oficina = Depends(get_current_oficina),
    session: AsyncSession = Depends(get_session),
):
    cli = await _load_cliente(session, oficina.id, cliente_id)
    repo = ChatRepository()
    messages = await repo.list_thread(
        session, oficina_id=oficina.id, cliente_id=cliente_id, limit=50
    )
    last_inbound = await repo.last_inbound_at(
        session, oficina_id=oficina.id, cliente_id=cliente_id
    )
    return ThreadResponse(
        cliente_id=cli.id,
        cliente_nome=cli.nome,
        cliente_telefone=cli.telefone,
        messages=[
            ChatMessageResponse(
                id=m.id,
                direction=m.direction,
                body=m.body,
                status=m.status,
                status_at=m.status_at,
                template_name=m.template_name,
                os_id=m.os_id,
                sent_at=m.sent_at,
                read_by_at=m.read_by_at,
            )
            for m in messages
        ],
        within_window=is_within_window(last_inbound),
        last_inbound_at=last_inbound,
    )


@router.post("/{cliente_id}/message", status_code=201)
@limiter.limit("30/minute")
async def send_message(
    request: Request,
    cliente_id: UUID,
    body: SendMessageRequest,
    oficina: Oficina = Depends(get_current_oficina),
    user: CurrentUser = Depends(get_current_user),
    session: AsyncSession = Depends(get_session),
):
    """Freeform message — only allowed inside 24h customer-initiated window."""
    cli = await _load_cliente(session, oficina.id, cliente_id)
    svc = _service()
    ok, sid = await svc.send_freeform(
        session,
        oficina_id=oficina.id,
        oficina_nome=oficina.nome,
        cliente_id=cli.id,
        cliente_telefone=cli.telefone,
        body=body.body,
    )
    if not ok and sid is None:
        # Could be: outside window OR Twilio send failed. Check window
        # explicitly so UI can surface the right reason.
        repo = ChatRepository()
        last = await repo.last_inbound_at(
            session, oficina_id=oficina.id, cliente_id=cli.id
        )
        if not is_within_window(last):
            raise HTTPException(
                status_code=400,
                detail=(
                    "Fora da janela de 24h. Use um template aprovado "
                    "(WhatsApp não permite mensagem livre quando o cliente "
                    "não escreveu nas últimas 24 horas)."
                ),
            )
        raise HTTPException(
            status_code=502, detail="Falha ao enviar via WhatsApp. Tente novamente."
        )

    await log_audit(
        session,
        oficina_id=oficina.id,
        user_id=user.user_id,
        user_email=user.email,
        user_role=user.role,
        action="chat.message_sent",
        target_type="cliente",
        target_id=str(cli.id),
        meta={"sid": sid, "freeform": True},
    )
    await session.commit()
    return {"sent": True, "message_sid": sid}


@router.post("/{cliente_id}/template", status_code=201)
async def send_template_message(
    cliente_id: UUID,
    body: SendTemplateRequest,
    oficina: Oficina = Depends(get_current_oficina),
    user: CurrentUser = Depends(get_current_user),
    session: AsyncSession = Depends(get_session),
):
    """Send an approved WhatsApp template. Allowed regardless of window."""
    if body.template not in _MESSAGES:
        raise HTTPException(status_code=400, detail="Template desconhecido")
    cli = await _load_cliente(session, oficina.id, cliente_id)
    svc = _service()
    ok, sid = await svc.send_template(
        session,
        oficina_id=oficina.id,
        oficina_nome=oficina.nome,
        cliente_id=cli.id,
        cliente_telefone=cli.telefone,
        template=body.template,
        variables=body.variables,
        os_id=body.os_id,
    )
    if not ok:
        raise HTTPException(status_code=502, detail="Falha ao enviar template.")

    await log_audit(
        session,
        oficina_id=oficina.id,
        user_id=user.user_id,
        user_email=user.email,
        user_role=user.role,
        action="chat.template_sent",
        target_type="cliente",
        target_id=str(cli.id),
        meta={"sid": sid, "template": body.template},
    )
    await session.commit()
    return {"sent": True, "message_sid": sid}


@router.post("/{cliente_id}/read", status_code=204)
async def mark_read(
    cliente_id: UUID,
    oficina: Oficina = Depends(get_current_oficina),
    session: AsyncSession = Depends(get_session),
):
    cli = await _load_cliente(session, oficina.id, cliente_id)
    repo = ChatRepository()
    await repo.mark_thread_read(session, oficina_id=oficina.id, cliente_id=cli.id)
