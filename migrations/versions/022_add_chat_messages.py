"""add chat_messages table

Revision ID: 022
Revises: 021
Create Date: 2026-05-11
"""

import sqlalchemy as sa
from alembic import op

revision = "022"
down_revision = "021"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "chat_messages",
        sa.Column("id", sa.Uuid(), primary_key=True),
        sa.Column("oficina_id", sa.Uuid(), nullable=False, index=True),
        sa.Column("cliente_id", sa.Uuid(), nullable=False, index=True),
        sa.Column("direction", sa.String(10), nullable=False),  # 'inbound' | 'outbound'
        sa.Column("body", sa.Text(), nullable=False),
        # Twilio MessageSid — unique when present. Inbound rows always have
        # one; outbound rows briefly NULL while Twilio API call is in flight,
        # then populated. Failed-before-Twilio sends keep it NULL forever.
        sa.Column("message_sid", sa.String(50), nullable=True, unique=True),
        sa.Column("status", sa.String(20), nullable=True),
        sa.Column("status_at", sa.DateTime(timezone=True), nullable=True),
        # Optional FK to the OS that triggered this message. NULL for ad-hoc
        # chat sends. NOT a hard FK on purpose — chat persists even if OS
        # is soft-deleted/cancelled.
        sa.Column("os_id", sa.Uuid(), nullable=True),
        # Name of the WhatsApp template used (matches _MESSAGES key in
        # whatsapp.py). NULL = freeform message (only allowed inside the
        # 24h customer-initiated window).
        sa.Column("template_name", sa.String(60), nullable=True),
        sa.Column(
            "sent_at",
            sa.DateTime(timezone=True),
            nullable=False,
            server_default=sa.func.now(),
        ),
        # When a workshop user opened the inbox and saw an inbound message.
        # NULL = unread. For outbound rows we reuse this for Twilio's "read"
        # event (status='read'), but it's mostly relevant for inbound.
        sa.Column("read_by_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            nullable=False,
            server_default=sa.func.now(),
        ),
    )

    # Thread queries: latest messages per (oficina, cliente).
    op.create_index(
        "ix_chat_oficina_cliente_sent",
        "chat_messages",
        ["oficina_id", "cliente_id", sa.text("sent_at DESC")],
    )
    # Unread badge query: COUNT inbound WHERE read_by_at IS NULL by oficina.
    # Partial index keeps it tiny — only unread inbound rows.
    op.create_index(
        "ix_chat_unread_inbound",
        "chat_messages",
        ["oficina_id"],
        postgresql_where=sa.text("direction = 'inbound' AND read_by_at IS NULL"),
    )


def downgrade() -> None:
    op.drop_index("ix_chat_unread_inbound", table_name="chat_messages")
    op.drop_index("ix_chat_oficina_cliente_sent", table_name="chat_messages")
    op.drop_table("chat_messages")
