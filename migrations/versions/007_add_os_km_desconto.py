"""add quilometragem and desconto to ordens_servico

Revision ID: 007
Revises: 006
Create Date: 2026-05-06
"""

import sqlalchemy as sa
from alembic import op

revision = "007"
down_revision = "006"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column(
        "ordens_servico",
        sa.Column("quilometragem", sa.Integer(), nullable=True),
    )
    op.add_column(
        "ordens_servico",
        sa.Column(
            "desconto",
            sa.Numeric(10, 2),
            nullable=False,
            server_default="0",
        ),
    )


def downgrade() -> None:
    op.drop_column("ordens_servico", "desconto")
    op.drop_column("ordens_servico", "quilometragem")
