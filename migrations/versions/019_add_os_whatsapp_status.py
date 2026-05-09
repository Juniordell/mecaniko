"""add whatsapp delivery tracking columns to ordens_servico

Revision ID: 019
Revises: 018
Create Date: 2026-05-09
"""

import sqlalchemy as sa
from alembic import op

revision = "019"
down_revision = "018"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column(
        "ordens_servico",
        sa.Column("whatsapp_message_sid", sa.String(50), nullable=True, index=True),
    )
    op.add_column(
        "ordens_servico",
        sa.Column("whatsapp_status", sa.String(20), nullable=True),
    )
    op.add_column(
        "ordens_servico",
        sa.Column("whatsapp_status_at", sa.DateTime(timezone=True), nullable=True),
    )


def downgrade() -> None:
    op.drop_column("ordens_servico", "whatsapp_status_at")
    op.drop_column("ordens_servico", "whatsapp_status")
    op.drop_column("ordens_servico", "whatsapp_message_sid")
