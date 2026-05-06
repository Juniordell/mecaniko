"""add garantia_meses to itens_os

Revision ID: 009
Revises: 008
Create Date: 2026-05-06
"""

import sqlalchemy as sa
from alembic import op

revision = "009"
down_revision = "008"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column(
        "itens_os",
        sa.Column("garantia_meses", sa.Integer(), nullable=True),
    )


def downgrade() -> None:
    op.drop_column("itens_os", "garantia_meses")
