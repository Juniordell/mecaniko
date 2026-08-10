"""Repository class for OrdemServico ORM operations."""

from datetime import datetime, timedelta, timezone
from decimal import Decimal
from uuid import UUID, uuid4

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from mecaniko.os.db import ItemOSTable, LembreteRevisaoTable, OSTable


class OSRepository:
    async def create(
        self,
        session: AsyncSession,
        *,
        oficina_id: UUID,
        mecanico_id: UUID | None = None,
        veiculo_id: UUID,
        quilometragem: int | None = None,
    ) -> OSTable:
        count_result = await session.execute(
            select(func.count()).select_from(OSTable)
        )
        count = count_result.scalar_one()
        numero = f"OS-{count + 1:04d}"
        now = datetime.now(timezone.utc)
        row = OSTable(
            id=uuid4(),
            numero=numero,
            status="rascunho",
            criado_em=now,
            atualizado_em=now,
            oficina_id=oficina_id,
            mecanico_id=mecanico_id,
            veiculo_id=veiculo_id,
            fotos=[],
            quilometragem=quilometragem,
        )
        session.add(row)
        await session.commit()
        await session.refresh(row)
        return row

    async def find_by_id(
        self,
        session: AsyncSession,
        id: UUID,
        oficina_id: UUID | None = None,
    ) -> OSTable | None:
        """Lookup OS by id. Pass oficina_id to enforce tenant scoping —
        returns None if the OS exists but belongs to a different oficina.

        Internal callers (scheduler, cron jobs) may omit oficina_id to do
        cross-tenant lookups. ALL route handlers MUST pass it. Audited
        2026-05-11 — see security audit for the IDOR fixes that introduced
        this parameter.
        """
        result = await session.execute(
            select(OSTable)
            .options(selectinload(OSTable.itens))
            .where(OSTable.id == id)
        )
        row = result.scalar_one_or_none()
        if row is None:
            return None
        if oficina_id is not None and str(row.oficina_id) != str(oficina_id):
            return None
        return row

    async def find_by_token(self, session: AsyncSession, token: UUID) -> OSTable | None:
        """Resolve an OS by its public approval token, rejecting expired ones.

        The token is emailed/WhatsApp'd to the customer and grants access to
        the full OS (line items, totals, customer name) on the public
        /aprovacao pages. Without the expiry check here, a leaked or forwarded
        link would expose that data forever — the intended 7-day window was
        effectively infinite. The write path (registrar_aprovacao) checks
        expiry too; this closes the read paths.
        """
        result = await session.execute(
            select(OSTable)
            .options(selectinload(OSTable.itens))
            .where(OSTable.token_aprovacao == token)
        )
        row = result.scalar_one_or_none()
        if row is None:
            return None
        expira = row.token_expira_em
        if expira is not None:
            # Postgres returns tz-aware datetimes; SQLite (dev/tests) returns
            # naive. Normalize to UTC so the comparison never raises TypeError.
            if expira.tzinfo is None:
                expira = expira.replace(tzinfo=timezone.utc)
            if expira < datetime.now(timezone.utc):
                return None
        return row

    async def list_by_oficina(self, session: AsyncSession, oficina_id: UUID) -> list[OSTable]:
        result = await session.execute(
            select(OSTable)
            .options(selectinload(OSTable.itens))
            .where(OSTable.oficina_id == oficina_id)
            .order_by(OSTable.criado_em.desc())
        )
        return list(result.scalars().all())

    async def add_foto(self, session: AsyncSession, os_id: UUID, url: str) -> OSTable:
        row = await session.get(OSTable, os_id)
        if row is None:
            raise LookupError("row not found (route should have 404'd already)")
        row.fotos = (row.fotos or []) + [url]
        row.atualizado_em = datetime.now(timezone.utc)
        await session.commit()
        await session.refresh(row)
        return row

    async def remove_foto(self, session: AsyncSession, os_id: UUID, url: str) -> OSTable | None:
        row = await session.get(OSTable, os_id)
        if row is None:
            return None
        fotos = list(row.fotos or [])
        # Match either the bare stored path (e.g. 'os/abc/foo.jpg') or the
        # /uploads/-prefixed form returned by the API
        candidates = {url}
        if url.startswith("/uploads/"):
            candidates.add(url[len("/uploads/"):])
        else:
            candidates.add(f"/uploads/{url}")
        new_fotos = [f for f in fotos if f not in candidates]
        if len(new_fotos) == len(fotos):
            return row  # nothing removed
        row.fotos = new_fotos
        row.atualizado_em = datetime.now(timezone.utc)
        await session.commit()
        await session.refresh(row)
        return row

    async def set_voz_url(self, session: AsyncSession, os_id: UUID, url: str) -> OSTable:
        row = await session.get(OSTable, os_id)
        if row is None:
            raise LookupError("row not found (route should have 404'd already)")
        row.voz_url = url
        row.atualizado_em = datetime.now(timezone.utc)
        await session.commit()
        await session.refresh(row)
        return row

    async def set_ai_fields(
        self,
        session: AsyncSession,
        os_id: UUID,
        *,
        transcript: str,
        tipo_servico: str,
        descricao: str,
    ) -> OSTable:
        row = await session.get(OSTable, os_id)
        if row is None:
            raise LookupError("row not found (route should have 404'd already)")
        row.descricao_transcrita = transcript
        row.tipo_servico = tipo_servico
        row.descricao_estruturada = descricao
        row.atualizado_em = datetime.now(timezone.utc)
        await session.commit()
        await session.refresh(row)
        return row

    async def add_item(
        self,
        session: AsyncSession,
        os_id: UUID,
        item_data: dict,
    ) -> ItemOSTable:
        item = ItemOSTable(
            id=uuid4(),
            os_id=os_id,
            descricao=item_data["descricao"],
            tipo=item_data["tipo"],
            quantidade=item_data["quantidade"],
            valor_unitario=item_data["valor_unitario"],
            valor_total=item_data["valor_total"],
            garantia_meses=item_data.get("garantia_meses"),
        )
        session.add(item)
        await session.commit()
        await session.refresh(item)
        return item

    async def update_totals(
        self,
        session: AsyncSession,
        os_id: UUID,
        *,
        mao_obra: Decimal,
        pecas: Decimal,
        total: Decimal,
    ) -> OSTable:
        row = await session.get(OSTable, os_id)
        if row is None:
            raise LookupError("row not found (route should have 404'd already)")
        row.total_mao_obra = mao_obra
        row.total_pecas = pecas
        row.total = total
        row.atualizado_em = datetime.now(timezone.utc)
        await session.commit()
        await session.refresh(row)
        return row

    async def set_aprovacao_token(
        self,
        session: AsyncSession,
        os_id: UUID,
        token: UUID,
        expira_em: datetime,
    ) -> OSTable:
        row = await session.get(OSTable, os_id)
        if row is None:
            raise LookupError("row not found (route should have 404'd already)")
        row.token_aprovacao = token
        row.token_expira_em = expira_em
        row.status = "aguardando_aprovacao"
        row.atualizado_em = datetime.now(timezone.utc)
        await session.commit()
        await session.refresh(row)
        return row

    async def set_whatsapp_status(
        self,
        session: AsyncSession,
        *,
        message_sid: str,
        status: str,
    ) -> OSTable | None:
        """Update by Twilio message SID (lookup is unique). Idempotent."""
        from sqlalchemy import select as _select
        result = await session.execute(
            _select(OSTable).where(OSTable.whatsapp_message_sid == message_sid)
        )
        row = result.scalar_one_or_none()
        if row is None:
            return None
        # Don't downgrade: read > delivered > sent > queued. If a later
        # webhook arrives out of order with a "lower" status, keep the higher.
        rank = {
            "queued": 0,
            "sent": 1,
            "delivered": 2,
            "read": 3,
            "failed": 4,
            "undelivered": 4,
        }
        current_rank = rank.get(row.whatsapp_status or "", -1)
        new_rank = rank.get(status, -1)
        if new_rank < current_rank and status not in ("failed", "undelivered"):
            return row
        row.whatsapp_status = status
        row.whatsapp_status_at = datetime.now(timezone.utc)
        await session.commit()
        await session.refresh(row)
        return row

    async def set_whatsapp_send(
        self,
        session: AsyncSession,
        os_id: UUID,
        *,
        message_sid: str | None,
    ) -> OSTable:
        """Persist the SID returned by Twilio at send time. Pre-status."""
        row = await session.get(OSTable, os_id)
        if row is None:
            raise LookupError("row not found (route should have 404'd already)")
        row.whatsapp_message_sid = message_sid
        row.whatsapp_status = "queued" if message_sid else None
        row.whatsapp_status_at = datetime.now(timezone.utc)
        await session.commit()
        await session.refresh(row)
        return row

    async def registrar_aprovacao(
        self,
        session: AsyncSession,
        os_id: UUID,
        *,
        assinatura: str,
        ip: str,
        itens_aprovados: list[UUID],
    ) -> OSTable:
        row = await session.get(OSTable, os_id)
        if row is None:
            raise LookupError("row not found (route should have 404'd already)")
        row.status = "aprovada"
        row.assinatura_digital = assinatura
        row.ip_aprovacao = ip
        row.aprovado_em = datetime.now(timezone.utc)
        row.atualizado_em = datetime.now(timezone.utc)
        for item_id in itens_aprovados:
            item = await session.get(ItemOSTable, item_id)
            if item and str(item.os_id) == str(os_id):
                item.aprovado = True
        await session.commit()
        await session.refresh(row)
        return row

    async def set_status(self, session: AsyncSession, os_id: UUID, status: str) -> OSTable:
        row = await session.get(OSTable, os_id)
        if row is None:
            raise LookupError("row not found (route should have 404'd already)")
        now = datetime.now(timezone.utc)
        row.status = status
        row.atualizado_em = now
        # Stamp iniciado_em on the FIRST transition to em_andamento and
        # never overwrite — total aging is more useful than per-segment.
        if status == "em_andamento" and row.iniciado_em is None:
            row.iniciado_em = now
        await session.commit()
        await session.refresh(row)
        return row

    async def update_item(
        self,
        session: AsyncSession,
        item_id: UUID,
        os_id: UUID,
        *,
        descricao: str,
        tipo: str,
        quantidade: Decimal,
        valor_unitario: Decimal,
        valor_total: Decimal,
        garantia_meses: int | None = None,
    ) -> ItemOSTable | None:
        item = await session.get(ItemOSTable, item_id)
        if item is None or item.os_id != os_id:
            return None
        item.descricao = descricao
        item.tipo = tipo
        item.quantidade = quantidade
        item.valor_unitario = valor_unitario
        item.valor_total = valor_total
        item.garantia_meses = garantia_meses
        await session.commit()
        await session.refresh(item)
        return item

    async def delete_item(
        self,
        session: AsyncSession,
        item_id: UUID,
        os_id: UUID,
    ) -> bool:
        item = await session.get(ItemOSTable, item_id)
        if item is None or item.os_id != os_id:
            return False
        await session.delete(item)
        await session.commit()
        return True

    async def store_nfse(
        self,
        session: AsyncSession,
        os_id: UUID,
        *,
        numero: str,
        pdf_url: str | None,
        emitida_em: datetime,
    ) -> OSTable:
        row = await session.get(OSTable, os_id)
        if row is None:
            raise LookupError("row not found (route should have 404'd already)")
        row.nfse_numero = numero
        row.nfse_pdf_url = pdf_url
        row.nfse_emitida_em = emitida_em
        row.atualizado_em = datetime.now(timezone.utc)
        await session.commit()
        await session.refresh(row)
        return row

    async def recalculate_totals(
        self,
        session: AsyncSession,
        os_id: UUID,
    ) -> OSTable:
        result = await session.execute(
            select(ItemOSTable).where(ItemOSTable.os_id == os_id)
        )
        items = list(result.scalars().all())
        mao_obra = sum(
            (i.valor_total for i in items if i.tipo == "mao_obra"), Decimal("0.00")
        )
        pecas = sum(
            (i.valor_total for i in items if i.tipo == "peca"), Decimal("0.00")
        )
        os_row = await session.get(OSTable, os_id)
        desconto = os_row.desconto if os_row is not None else Decimal("0.00")
        total = max(mao_obra + pecas - desconto, Decimal("0.00"))
        return await self.update_totals(
            session, os_id, mao_obra=mao_obra, pecas=pecas, total=total
        )

    async def set_desconto(
        self,
        session: AsyncSession,
        os_id: UUID,
        desconto: Decimal,
    ) -> OSTable | None:
        row = await session.get(OSTable, os_id)
        if row is None:
            return None
        row.desconto = desconto
        row.atualizado_em = datetime.now(timezone.utc)
        await session.commit()
        return await self.recalculate_totals(session, os_id)


class LembreteRepository:
    async def create_batch(
        self,
        session: AsyncSession,
        *,
        os_id: UUID,
        cliente_telefone: str,
        veiculo_descricao: str,
        concluida_em: datetime,
    ) -> list[LembreteRevisaoTable]:
        rows = []
        for dias in (30, 60, 90):
            row = LembreteRevisaoTable(
                id=uuid4(),
                os_id=os_id,
                cliente_telefone=cliente_telefone,
                veiculo_descricao=veiculo_descricao,
                dias=dias,
                enviar_em=concluida_em + timedelta(days=dias),
                enviado=False,
            )
            session.add(row)
            rows.append(row)
        await session.commit()
        return rows

    async def list_pending(
        self, session: AsyncSession, now: datetime
    ) -> list[LembreteRevisaoTable]:
        result = await session.execute(
            select(LembreteRevisaoTable)
            .where(LembreteRevisaoTable.enviar_em <= now)
            .where(LembreteRevisaoTable.enviado == False)  # noqa: E712
            .where(LembreteRevisaoTable.cancelado == False)  # noqa: E712
        )
        return list(result.scalars().all())

    async def list_by_os(self, session: AsyncSession, os_id: UUID) -> list[LembreteRevisaoTable]:
        result = await session.execute(
            select(LembreteRevisaoTable)
            .where(LembreteRevisaoTable.os_id == os_id)
            .order_by(LembreteRevisaoTable.enviar_em)
        )
        return list(result.scalars().all())

    async def find_by_id_with_os(
        self, session: AsyncSession, lembrete_id: UUID
    ) -> tuple[LembreteRevisaoTable, OSTable] | None:
        result = await session.execute(
            select(LembreteRevisaoTable, OSTable)
            .join(OSTable, OSTable.id == LembreteRevisaoTable.os_id)
            .where(LembreteRevisaoTable.id == lembrete_id)
        )
        row = result.first()
        if row is None:
            return None
        return row[0], row[1]

    async def cancel(self, session: AsyncSession, lembrete_id: UUID) -> None:
        row = await session.get(LembreteRevisaoTable, lembrete_id)
        if row is None:
            raise LookupError("row not found (route should have 404'd already)")
        row.cancelado = True
        await session.commit()

    async def mark_sent(self, session: AsyncSession, lembrete_id: UUID) -> None:
        row = await session.get(LembreteRevisaoTable, lembrete_id)
        if row is None:
            raise LookupError("row not found (route should have 404'd already)")
        row.enviado = True
        row.enviado_em = datetime.now(timezone.utc)
        await session.commit()
