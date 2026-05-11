"""Repository for chat_messages.

Two read shapes:
1. **Inbox** — one row per cliente: (cliente, last_message, unread_count).
   Used by /chat sidebar.
2. **Thread** — chronological list of messages for one cliente.
   Used by /chat conversation pane.

One write shape:
- `create_outbound` and `create_inbound` insert single rows. SID is unique
  (DB constraint), so retries that try to write the same Twilio MessageSid
  raise IntegrityError — caller catches and skips silently for idempotency.
"""

from __future__ import annotations

from datetime import datetime, timedelta, timezone
from uuid import UUID, uuid4

from sqlalchemy import and_, func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession

from mecaniko.chat.db import ChatMessageTable
from mecaniko.clientes.db import ClienteTable


class ChatRepository:
    # ------------------------------------------------------------------
    # Writes
    # ------------------------------------------------------------------

    async def create_outbound(
        self,
        session: AsyncSession,
        *,
        oficina_id: UUID,
        cliente_id: UUID,
        body: str,
        message_sid: str | None,
        template_name: str | None = None,
        os_id: UUID | None = None,
    ) -> ChatMessageTable | None:
        """Insert outbound row. Returns None if MessageSid was already
        persisted (duplicate retry — idempotent skip).
        """
        now = datetime.now(timezone.utc)
        row = ChatMessageTable(
            id=uuid4(),
            oficina_id=oficina_id,
            cliente_id=cliente_id,
            direction="outbound",
            body=body,
            message_sid=message_sid,
            status="queued" if message_sid else "failed",
            status_at=now,
            os_id=os_id,
            template_name=template_name,
            sent_at=now,
            created_at=now,
        )
        session.add(row)
        try:
            await session.commit()
        except IntegrityError:
            await session.rollback()
            return None
        await session.refresh(row)
        return row

    async def create_inbound(
        self,
        session: AsyncSession,
        *,
        oficina_id: UUID,
        cliente_id: UUID,
        body: str,
        message_sid: str,
        sent_at: datetime | None = None,
    ) -> ChatMessageTable | None:
        """Insert inbound row. Returns None on duplicate SID (Twilio
        retried the webhook — idempotent skip)."""
        now = datetime.now(timezone.utc)
        row = ChatMessageTable(
            id=uuid4(),
            oficina_id=oficina_id,
            cliente_id=cliente_id,
            direction="inbound",
            body=body,
            message_sid=message_sid,
            status=None,
            status_at=None,
            os_id=None,
            template_name=None,
            sent_at=sent_at or now,
            read_by_at=None,
            created_at=now,
        )
        session.add(row)
        try:
            await session.commit()
        except IntegrityError:
            await session.rollback()
            return None
        await session.refresh(row)
        return row

    async def set_outbound_status(
        self,
        session: AsyncSession,
        *,
        message_sid: str,
        status: str,
    ) -> ChatMessageTable | None:
        """Update by Twilio MessageSid. Monotonic — only allow status
        progression, never downgrade. failed/undelivered always overrides.
        """
        result = await session.execute(
            select(ChatMessageTable).where(ChatMessageTable.message_sid == message_sid)
        )
        row = result.scalar_one_or_none()
        if row is None:
            return None
        rank = {
            "queued": 0,
            "sent": 1,
            "delivered": 2,
            "read": 3,
            "failed": 4,
            "undelivered": 4,
        }
        current = rank.get(row.status or "", -1)
        new = rank.get(status, -1)
        if new < current and status not in ("failed", "undelivered"):
            return row
        row.status = status
        row.status_at = datetime.now(timezone.utc)
        await session.commit()
        await session.refresh(row)
        return row

    async def mark_thread_read(
        self,
        session: AsyncSession,
        *,
        oficina_id: UUID,
        cliente_id: UUID,
    ) -> int:
        """Mark all inbound messages in a thread as read. Returns the
        count of rows updated."""
        now = datetime.now(timezone.utc)
        result = await session.execute(
            select(ChatMessageTable).where(
                and_(
                    ChatMessageTable.oficina_id == oficina_id,
                    ChatMessageTable.cliente_id == cliente_id,
                    ChatMessageTable.direction == "inbound",
                    ChatMessageTable.read_by_at.is_(None),
                )
            )
        )
        rows = list(result.scalars().all())
        for r in rows:
            r.read_by_at = now
        if rows:
            await session.commit()
        return len(rows)

    # ------------------------------------------------------------------
    # Reads
    # ------------------------------------------------------------------

    async def list_thread(
        self,
        session: AsyncSession,
        *,
        oficina_id: UUID,
        cliente_id: UUID,
        limit: int = 50,
        before: datetime | None = None,
    ) -> list[ChatMessageTable]:
        """Latest N messages first. Pagination via `before` (older-than)."""
        stmt = (
            select(ChatMessageTable)
            .where(
                ChatMessageTable.oficina_id == oficina_id,
                ChatMessageTable.cliente_id == cliente_id,
            )
            .order_by(ChatMessageTable.sent_at.desc())
            .limit(limit)
        )
        if before is not None:
            stmt = stmt.where(ChatMessageTable.sent_at < before)
        result = await session.execute(stmt)
        rows = list(result.scalars().all())
        # Return oldest first so UI just appends bottom.
        rows.reverse()
        return rows

    async def list_inbox(
        self,
        session: AsyncSession,
        oficina_id: UUID,
        *,
        limit: int = 50,
    ) -> list[dict]:
        """One row per cliente with last message + unread count.

        Single round-trip via subquery: for each cliente in this oficina
        that has chat history, pick MAX(sent_at) row + COUNT unread.
        """
        # Subquery: most recent message per (oficina, cliente)
        sub_latest = (
            select(
                ChatMessageTable.cliente_id,
                func.max(ChatMessageTable.sent_at).label("last_sent_at"),
            )
            .where(ChatMessageTable.oficina_id == oficina_id)
            .group_by(ChatMessageTable.cliente_id)
            .subquery()
        )

        latest_message = (
            select(ChatMessageTable)
            .join(
                sub_latest,
                and_(
                    ChatMessageTable.cliente_id == sub_latest.c.cliente_id,
                    ChatMessageTable.sent_at == sub_latest.c.last_sent_at,
                ),
            )
            .where(ChatMessageTable.oficina_id == oficina_id)
            .order_by(ChatMessageTable.sent_at.desc())
            .limit(limit)
        )
        latest_rows = (await session.execute(latest_message)).scalars().all()

        if not latest_rows:
            return []

        cliente_ids = [m.cliente_id for m in latest_rows]

        # Unread counts per cliente (single query)
        unread_q = (
            select(
                ChatMessageTable.cliente_id,
                func.count(ChatMessageTable.id).label("unread"),
            )
            .where(
                ChatMessageTable.oficina_id == oficina_id,
                ChatMessageTable.cliente_id.in_(cliente_ids),
                ChatMessageTable.direction == "inbound",
                ChatMessageTable.read_by_at.is_(None),
            )
            .group_by(ChatMessageTable.cliente_id)
        )
        unread_map = {r[0]: r[1] for r in (await session.execute(unread_q)).all()}

        # Cliente metadata (nome, telefone) for the inbox row
        clientes_q = select(ClienteTable).where(ClienteTable.id.in_(cliente_ids))
        cli_map = {
            c.id: c for c in (await session.execute(clientes_q)).scalars().all()
        }

        out = []
        for m in latest_rows:
            cli = cli_map.get(m.cliente_id)
            if cli is None:
                continue
            out.append(
                {
                    "cliente_id": m.cliente_id,
                    "cliente_nome": cli.nome,
                    "cliente_telefone": cli.telefone,
                    "last_message_body": m.body,
                    "last_message_direction": m.direction,
                    "last_message_at": m.sent_at,
                    "unread_count": int(unread_map.get(m.cliente_id, 0)),
                }
            )
        return out

    async def count_unread(self, session: AsyncSession, oficina_id: UUID) -> int:
        result = await session.execute(
            select(func.count(ChatMessageTable.id)).where(
                ChatMessageTable.oficina_id == oficina_id,
                ChatMessageTable.direction == "inbound",
                ChatMessageTable.read_by_at.is_(None),
            )
        )
        return int(result.scalar_one())

    async def last_inbound_at(
        self,
        session: AsyncSession,
        *,
        oficina_id: UUID,
        cliente_id: UUID,
    ) -> datetime | None:
        """For 24h-window UI hint. None if customer never replied."""
        result = await session.execute(
            select(func.max(ChatMessageTable.sent_at)).where(
                ChatMessageTable.oficina_id == oficina_id,
                ChatMessageTable.cliente_id == cliente_id,
                ChatMessageTable.direction == "inbound",
            )
        )
        return result.scalar_one_or_none()

    async def resolve_inbound_routing(
        self,
        session: AsyncSession,
        from_telefone: str,
    ) -> tuple[UUID, UUID] | None:
        """Given a phone number from an inbound webhook, decide which
        (oficina, cliente) should receive the message.

        Algorithm:
        1. Find all clientes with this telefone.
        2. For each, get the most recent message (inbound or outbound).
        3. Pick the cliente whose conversation has the most recent activity.
        4. If no clientes match → return None (caller auto-replies).
        """
        candidate_clientes = list(
            (
                await session.execute(
                    select(ClienteTable).where(ClienteTable.telefone == from_telefone)
                )
            )
            .scalars()
            .all()
        )
        if not candidate_clientes:
            return None

        if len(candidate_clientes) == 1:
            c = candidate_clientes[0]
            return (c.oficina_id, c.id)

        # Multi-oficina case: pick by latest activity.
        cliente_ids = [c.id for c in candidate_clientes]
        activity_q = (
            select(
                ChatMessageTable.cliente_id,
                func.max(ChatMessageTable.sent_at).label("last_at"),
            )
            .where(ChatMessageTable.cliente_id.in_(cliente_ids))
            .group_by(ChatMessageTable.cliente_id)
            .order_by(func.max(ChatMessageTable.sent_at).desc())
            .limit(1)
        )
        winner = (await session.execute(activity_q)).first()
        if winner is None:
            # No prior chat history — pick deterministically by UUID order
            # so retries route to the same oficina. Rare case; first inbound
            # of multi-oficina cliente without any chat history.
            best = sorted(candidate_clientes, key=lambda c: str(c.id))[0]
            return (best.oficina_id, best.id)
        winning_cliente = next(c for c in candidate_clientes if c.id == winner[0])
        return (winning_cliente.oficina_id, winning_cliente.id)


WINDOW = timedelta(hours=24)


def is_within_window(last_inbound: datetime | None) -> bool:
    """True if customer wrote in the last 24h (= freeform reply is free).
    Outside the window, only approved templates are allowed by WhatsApp."""
    if last_inbound is None:
        return False
    return datetime.now(timezone.utc) - last_inbound < WINDOW
