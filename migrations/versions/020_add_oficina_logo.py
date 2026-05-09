"""add logo_url to oficinas

Revision ID: 020
Revises: 019
Create Date: 2026-05-09
"""

import sqlalchemy as sa
from alembic import op

revision = "020"
down_revision = "019"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column(
        "oficinas",
        sa.Column("logo_url", sa.String(500), nullable=True),
    )


def downgrade() -> None:
    op.drop_column("oficinas", "logo_url")
