"""add pecas_estoque table

Revision ID: 013
Revises: 012
Create Date: 2026-05-07
"""

import sqlalchemy as sa
from alembic import op

revision = "013"
down_revision = "012"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "pecas_estoque",
        sa.Column("id", sa.Uuid(), primary_key=True),
        sa.Column("oficina_id", sa.Uuid(), nullable=False, index=True),
        sa.Column("descricao", sa.String(200), nullable=False),
        sa.Column("sku", sa.String(60), nullable=True, index=True),
        sa.Column("marca", sa.String(60), nullable=True),
        sa.Column("categoria", sa.String(40), nullable=True),
        sa.Column("quantidade", sa.Integer(), nullable=False, server_default="0"),
        sa.Column(
            "quantidade_minima", sa.Integer(), nullable=False, server_default="0"
        ),
        sa.Column("valor_compra", sa.Numeric(10, 2), nullable=True),
        sa.Column("valor_venda", sa.Numeric(10, 2), nullable=True),
        sa.Column("fornecedor_id", sa.Uuid(), nullable=True),
        sa.Column(
            "ativo", sa.Boolean(), nullable=False, server_default=sa.text("true")
        ),
        sa.Column(
            "criado_em",
            sa.DateTime(timezone=True),
            nullable=False,
            server_default=sa.func.now(),
        ),
        sa.Column(
            "atualizado_em",
            sa.DateTime(timezone=True),
            nullable=False,
            server_default=sa.func.now(),
        ),
    )


def downgrade() -> None:
    op.drop_table("pecas_estoque")
