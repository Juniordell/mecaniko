"""create clientes, veiculos, ordens_servico, itens_os tables

Revision ID: 001
Revises:
Create Date: 2026-04-30
"""

from alembic import op
import sqlalchemy as sa

revision = "001"
down_revision = None
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "clientes",
        sa.Column("id", sa.Uuid(), primary_key=True),
        sa.Column("nome", sa.String(120), nullable=False),
        sa.Column("telefone", sa.String(20), nullable=False),
        sa.Column("email", sa.String(200), nullable=True),
        sa.Column("oficina_id", sa.Uuid(), nullable=False),
    )
    op.create_index("ix_clientes_telefone_oficina", "clientes", ["telefone", "oficina_id"])

    op.create_table(
        "veiculos",
        sa.Column("id", sa.Uuid(), primary_key=True),
        sa.Column("placa", sa.String(10), nullable=False),
        sa.Column("marca", sa.String(50), nullable=False),
        sa.Column("modelo", sa.String(80), nullable=False),
        sa.Column("ano", sa.Integer(), nullable=False),
        sa.Column("cor", sa.String(40), nullable=True),
        sa.Column("cliente_id", sa.Uuid(), sa.ForeignKey("clientes.id"), nullable=False),
        sa.Column("oficina_id", sa.Uuid(), nullable=False),
    )
    op.create_index("ix_veiculos_placa_oficina", "veiculos", ["placa", "oficina_id"])

    op.create_table(
        "ordens_servico",
        sa.Column("id", sa.Uuid(), primary_key=True),
        sa.Column("numero", sa.String(20), nullable=False, unique=True),
        sa.Column("status", sa.String(30), nullable=False, server_default="rascunho"),
        sa.Column("criado_em", sa.DateTime(timezone=True), nullable=False),
        sa.Column("atualizado_em", sa.DateTime(timezone=True), nullable=False),
        sa.Column("oficina_id", sa.Uuid(), nullable=False),
        sa.Column("mecanico_id", sa.Uuid(), nullable=False),
        sa.Column("veiculo_id", sa.Uuid(), sa.ForeignKey("veiculos.id"), nullable=False),
        sa.Column("fotos", sa.JSON(), nullable=False, server_default="[]"),
        sa.Column("voz_url", sa.String(500), nullable=True),
        sa.Column("descricao_transcrita", sa.Text(), nullable=True),
        sa.Column("tipo_servico", sa.String(30), nullable=True),
        sa.Column("descricao_estruturada", sa.Text(), nullable=True),
        sa.Column("total_mao_obra", sa.Numeric(10, 2), nullable=False, server_default="0.00"),
        sa.Column("total_pecas", sa.Numeric(10, 2), nullable=False, server_default="0.00"),
        sa.Column("total", sa.Numeric(10, 2), nullable=False, server_default="0.00"),
        sa.Column("token_aprovacao", sa.Uuid(), nullable=True),
        sa.Column("token_expira_em", sa.DateTime(timezone=True), nullable=True),
        sa.Column("aprovado_em", sa.DateTime(timezone=True), nullable=True),
        sa.Column("assinatura_digital", sa.String(200), nullable=True),
        sa.Column("ip_aprovacao", sa.String(45), nullable=True),
    )
    op.create_index("ix_os_numero", "ordens_servico", ["numero"])
    op.create_index("ix_os_oficina", "ordens_servico", ["oficina_id"])
    op.create_index("ix_os_token", "ordens_servico", ["token_aprovacao"])

    op.create_table(
        "itens_os",
        sa.Column("id", sa.Uuid(), primary_key=True),
        sa.Column("os_id", sa.Uuid(), sa.ForeignKey("ordens_servico.id"), nullable=False),
        sa.Column("descricao", sa.String(200), nullable=False),
        sa.Column("tipo", sa.String(10), nullable=False),
        sa.Column("quantidade", sa.Numeric(10, 2), nullable=False),
        sa.Column("valor_unitario", sa.Numeric(10, 2), nullable=False),
        sa.Column("valor_total", sa.Numeric(10, 2), nullable=False),
        sa.Column("aprovado", sa.Boolean(), nullable=True),
    )


def downgrade() -> None:
    op.drop_table("itens_os")
    op.drop_table("ordens_servico")
    op.drop_table("veiculos")
    op.drop_table("clientes")
