"""add nfse columns to ordens_servico

Revision ID: 003
Revises: 002
Create Date: 2026-05-02
"""

import sqlalchemy as sa
from alembic import op

revision = "003"
down_revision = "002"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column("ordens_servico", sa.Column("nfse_numero", sa.String(50), nullable=True))
    op.add_column("ordens_servico", sa.Column("nfse_pdf_url", sa.String(500), nullable=True))
    op.add_column(
        "ordens_servico",
        sa.Column("nfse_emitida_em", sa.DateTime(timezone=True), nullable=True),
    )


def downgrade() -> None:
    op.drop_column("ordens_servico", "nfse_emitida_em")
    op.drop_column("ordens_servico", "nfse_pdf_url")
    op.drop_column("ordens_servico", "nfse_numero")
