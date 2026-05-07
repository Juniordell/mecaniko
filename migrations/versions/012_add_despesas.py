"""add despesas table for caixa/fechamento do dia

Revision ID: 012
Revises: 011
Create Date: 2026-05-06
"""

import sqlalchemy as sa
from alembic import op

revision = "012"
down_revision = "011"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "despesas",
        sa.Column("id", sa.Uuid(), primary_key=True),
        sa.Column("oficina_id", sa.Uuid(), nullable=False, index=True),
        sa.Column("descricao", sa.String(200), nullable=False),
        sa.Column("valor", sa.Numeric(10, 2), nullable=False),
        sa.Column("categoria", sa.String(40), nullable=True),
        sa.Column(
            "criado_em",
            sa.DateTime(timezone=True),
            nullable=False,
            server_default=sa.func.now(),
        ),
    )


def downgrade() -> None:
    op.drop_table("despesas")
