"""add fornecedores + pedidos_pecas tables

Revision ID: 006
Revises: 005
Create Date: 2026-05-06
"""

import sqlalchemy as sa
from alembic import op

revision = "006"
down_revision = "005"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "fornecedores",
        sa.Column("id", sa.Uuid(), primary_key=True),
        sa.Column("oficina_id", sa.Uuid(), nullable=False, index=True),
        sa.Column("nome", sa.String(120), nullable=False),
        sa.Column("whatsapp", sa.String(20), nullable=True),
        sa.Column("especialidade", sa.String(80), nullable=True),
        sa.Column("ativo", sa.Boolean(), nullable=False, server_default=sa.text("true")),
        sa.Column("criado_em", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
    )
    op.create_table(
        "pedidos_pecas",
        sa.Column("id", sa.Uuid(), primary_key=True),
        sa.Column("oficina_id", sa.Uuid(), nullable=False, index=True),
        sa.Column("os_id", sa.Uuid(), nullable=False, index=True),
        sa.Column("fornecedor_id", sa.Uuid(), nullable=True),
        sa.Column("fornecedor_nome", sa.String(120), nullable=False),
        sa.Column("fornecedor_whatsapp", sa.String(20), nullable=True),
        sa.Column("peca_descricao", sa.String(500), nullable=False),
        sa.Column("part_number", sa.String(120), nullable=True),
        sa.Column("valor", sa.Numeric(10, 2), nullable=False, server_default="0"),
        sa.Column("quantidade", sa.Integer(), nullable=False, server_default="1"),
        sa.Column("status", sa.String(40), nullable=False),
        sa.Column("whatsapp_enviado_em", sa.DateTime(timezone=True), nullable=True),
        sa.Column("criado_em", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
    )


def downgrade() -> None:
    op.drop_table("pedidos_pecas")
    op.drop_table("fornecedores")
