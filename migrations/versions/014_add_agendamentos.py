"""add agendamentos table

Revision ID: 014
Revises: 013
Create Date: 2026-05-07
"""

import sqlalchemy as sa
from alembic import op

revision = "014"
down_revision = "013"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "agendamentos",
        sa.Column("id", sa.Uuid(), primary_key=True),
        sa.Column("oficina_id", sa.Uuid(), nullable=False, index=True),
        sa.Column("cliente_id", sa.Uuid(), nullable=True),
        sa.Column("veiculo_id", sa.Uuid(), nullable=True),
        sa.Column("mecanico_id", sa.Uuid(), nullable=True),
        sa.Column("os_id", sa.Uuid(), nullable=True),
        sa.Column(
            "data_inicio", sa.DateTime(timezone=True), nullable=False, index=True
        ),
        sa.Column(
            "duracao_minutos", sa.Integer(), nullable=False, server_default="60"
        ),
        sa.Column("titulo", sa.String(200), nullable=False),
        sa.Column("descricao", sa.Text(), nullable=True),
        sa.Column(
            "status", sa.String(20), nullable=False, server_default="agendado"
        ),
        sa.Column("cliente_nome", sa.String(120), nullable=True),
        sa.Column("cliente_telefone", sa.String(20), nullable=True),
        sa.Column("veiculo_placa", sa.String(8), nullable=True),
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
    op.drop_table("agendamentos")
