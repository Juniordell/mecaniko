"""add onboarding_completed_at to oficinas

Revision ID: 021
Revises: 020
Create Date: 2026-05-10
"""

import sqlalchemy as sa
from alembic import op

revision = "021"
down_revision = "020"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column(
        "oficinas",
        sa.Column("onboarding_completed_at", sa.DateTime(timezone=True), nullable=True),
    )


def downgrade() -> None:
    op.drop_column("oficinas", "onboarding_completed_at")
