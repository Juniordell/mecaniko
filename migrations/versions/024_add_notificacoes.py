"""add notificacoes table (in-app notification feed)

Revision ID: 024
Revises: 023
Create Date: 2026-07-30
"""

import sqlalchemy as sa
from alembic import op

revision = "024"
down_revision = "023"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "notificacoes",
        sa.Column("id", sa.Uuid(), primary_key=True),
        sa.Column("oficina_id", sa.Uuid(), nullable=False),
        sa.Column("tipo", sa.String(40), nullable=False),
        sa.Column("titulo", sa.String(200), nullable=False),
        sa.Column("corpo", sa.String(500), nullable=True),
        sa.Column("href", sa.String(300), nullable=True),
        sa.Column("lida", sa.Boolean(), nullable=False, server_default=sa.false()),
        sa.Column("criado_em", sa.DateTime(timezone=True), nullable=False),
    )
    op.create_index("ix_notificacoes_oficina_id", "notificacoes", ["oficina_id"])
    op.create_index("ix_notificacoes_lida", "notificacoes", ["lida"])
    op.create_index("ix_notificacoes_criado_em", "notificacoes", ["criado_em"])


def downgrade() -> None:
    op.drop_table("notificacoes")
