"""add comissao_pct to mecanicos

Revision ID: 011
Revises: 010
Create Date: 2026-05-06
"""

import sqlalchemy as sa
from alembic import op

revision = "011"
down_revision = "010"
branch_labels = None
depends_on = None


def upgrade() -> None:
    # Percent-of-mão-de-obra paid out as commission. 0..100, two decimals.
    # Null = no commission configured (mechanic shows 0 to pay).
    op.add_column(
        "mecanicos",
        sa.Column("comissao_pct", sa.Numeric(5, 2), nullable=True),
    )


def downgrade() -> None:
    op.drop_column("mecanicos", "comissao_pct")
