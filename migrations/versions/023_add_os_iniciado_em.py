"""add iniciado_em column to ordens_servico

Revision ID: 023
Revises: 022
Create Date: 2026-05-20
"""

import sqlalchemy as sa
from alembic import op

revision = "023"
down_revision = "022"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column(
        "ordens_servico",
        sa.Column("iniciado_em", sa.DateTime(timezone=True), nullable=True),
    )
    # Backfill: rows already in em_andamento at migration time get
    # atualizado_em as an approximate start (set_status stamps both on
    # transition, so atualizado_em ≈ the last time status changed).
    # Rough but better than null for in-flight work when this deploys.
    op.execute(
        "UPDATE ordens_servico "
        "SET iniciado_em = atualizado_em "
        "WHERE status = 'em_andamento' AND iniciado_em IS NULL"
    )


def downgrade() -> None:
    op.drop_column("ordens_servico", "iniciado_em")
