"""add lembretes_revisao table for 30/60/90-day maintenance reminders

Revision ID: 002
Revises: 001
Create Date: 2026-05-01
"""

import sqlalchemy as sa
from alembic import op

revision = "002"
down_revision = "001"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "lembretes_revisao",
        sa.Column("id", sa.Uuid(), primary_key=True),
        sa.Column(
            "os_id",
            sa.Uuid(),
            sa.ForeignKey("ordens_servico.id"),
            nullable=False,
        ),
        sa.Column("cliente_telefone", sa.String(20), nullable=False),
        sa.Column("veiculo_descricao", sa.String(120), nullable=False),
        sa.Column("dias", sa.Integer(), nullable=False),
        sa.Column("enviar_em", sa.DateTime(timezone=True), nullable=False),
        sa.Column("enviado", sa.Boolean(), nullable=False, server_default="false"),
        sa.Column("enviado_em", sa.DateTime(timezone=True), nullable=True),
    )
    op.create_index(
        "ix_lembretes_revisao_enviar_em",
        "lembretes_revisao",
        ["enviar_em"],
    )


def downgrade() -> None:
    op.drop_index("ix_lembretes_revisao_enviar_em", table_name="lembretes_revisao")
    op.drop_table("lembretes_revisao")
