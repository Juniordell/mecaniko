"""One-shot: synthesize chat_messages rows from existing OS WhatsApp sends.

Before the chat module shipped (commit c521070), the OSService sent
WhatsApp orçamentos directly via TwilioWhatsAppClient and tracked the
result in `ordens_servico.whatsapp_message_sid` (CEO #45). This script
reads those OSes and creates the corresponding chat_messages row so
the /chat inbox shows them as the first turn of each conversation.

Idempotent: if a chat_messages row with the same `message_sid` already
exists, skip. Safe to run multiple times.

Run from the repo root after migration 022:
  uv run python scripts/backfill_chat_messages.py [--dry-run]
"""

from __future__ import annotations

import argparse
import asyncio
import logging
import sys
from uuid import uuid4

from sqlalchemy import select
from sqlalchemy.ext.asyncio import async_sessionmaker, create_async_engine

from mecaniko.chat.db import ChatMessageTable
from mecaniko.chat.service import with_branding
from mecaniko.clientes.db import VeiculoTable
from mecaniko.config import get_settings
from mecaniko.oficinas.db import OficinasTable
from mecaniko.os.db import OSTable
from mecaniko.os.templates import TEMPLATE_APROVACAO_LINK, build_vars
from mecaniko.whatsapp import _render_body

logging.basicConfig(level=logging.INFO, format="%(message)s")
log = logging.getLogger("backfill")


async def backfill(dry_run: bool) -> int:
    settings = get_settings()
    engine = create_async_engine(settings.database_url, echo=False)
    Session = async_sessionmaker(engine, expire_on_commit=False)

    created = 0
    skipped_existing = 0
    skipped_no_sid = 0
    skipped_missing_cliente = 0

    async with Session() as session:
        # All OSes that ever had a WhatsApp send (CEO #45 column populated)
        result = await session.execute(
            select(OSTable).where(OSTable.whatsapp_message_sid.isnot(None))
        )
        oses = list(result.scalars().all())
        log.info("Scanning %d OS with whatsapp_message_sid populated", len(oses))

        # Index oficinas + veiculos in one go for efficiency
        oficina_ids = {o.oficina_id for o in oses}
        veiculo_ids = {o.veiculo_id for o in oses}
        of_rows = (
            (
                await session.execute(
                    select(OficinasTable).where(OficinasTable.id.in_(oficina_ids))
                )
            )
            .scalars()
            .all()
        )
        of_map = {o.id: o for o in of_rows}
        veh_rows = (
            (
                await session.execute(
                    select(VeiculoTable).where(VeiculoTable.id.in_(veiculo_ids))
                )
            )
            .scalars()
            .all()
        )
        veh_map = {v.id: v for v in veh_rows}

        for os_row in oses:
            sid = os_row.whatsapp_message_sid
            if not sid:
                skipped_no_sid += 1
                continue

            # Already mirrored?
            existing = (
                await session.execute(
                    select(ChatMessageTable).where(
                        ChatMessageTable.message_sid == sid
                    )
                )
            ).scalar_one_or_none()
            if existing is not None:
                skipped_existing += 1
                continue

            veiculo = veh_map.get(os_row.veiculo_id)
            if veiculo is None:
                skipped_missing_cliente += 1
                continue

            oficina = of_map.get(os_row.oficina_id)
            oficina_nome = oficina.nome if oficina else "Oficina"

            # Best-effort rebuild of the body. Approval flow used
            # TEMPLATE_APROVACAO_LINK with token + base_url; we don't have
            # exact base_url from when it was sent but settings is close.
            try:
                variables = build_vars(
                    TEMPLATE_APROVACAO_LINK,
                    os_row,
                    oficina_nome=oficina_nome,
                    base_url=settings.canonical_frontend_url,
                )
                rendered = _render_body(TEMPLATE_APROVACAO_LINK, variables)
                branded = with_branding(oficina_nome, rendered)
            except Exception:
                branded = f"🔧 *{oficina_nome}*\n\n[OS {os_row.numero}] orçamento enviado"

            if dry_run:
                log.info(
                    "  [dry] would create chat row for OS %s sid=%s cliente=%s",
                    os_row.numero,
                    sid,
                    veiculo.cliente_id,
                )
                created += 1
                continue

            row = ChatMessageTable(
                id=uuid4(),
                oficina_id=os_row.oficina_id,
                cliente_id=veiculo.cliente_id,
                direction="outbound",
                body=branded,
                message_sid=sid,
                status=os_row.whatsapp_status or "sent",
                status_at=os_row.whatsapp_status_at or os_row.criado_em,
                os_id=os_row.id,
                template_name=TEMPLATE_APROVACAO_LINK,
                sent_at=os_row.criado_em,
                read_by_at=None,
                created_at=os_row.criado_em,
            )
            session.add(row)
            created += 1
            log.info("  created chat row for OS %s sid=%s", os_row.numero, sid)

        if not dry_run:
            await session.commit()

    await engine.dispose()

    log.info("\n--- summary ---")
    log.info("created:                 %d", created)
    log.info("skipped (already mirror): %d", skipped_existing)
    log.info("skipped (no SID):        %d", skipped_no_sid)
    log.info("skipped (missing veículo):%d", skipped_missing_cliente)
    if dry_run:
        log.info("(dry run — DB was not modified)")
    return 0


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--dry-run", action="store_true", help="don't write DB")
    args = parser.parse_args()
    sys.exit(asyncio.run(backfill(dry_run=args.dry_run)))
