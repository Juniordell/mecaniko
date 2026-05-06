"""add endereco, cidade, estado, cep to oficinas

Revision ID: 008
Revises: 007
Create Date: 2026-05-06
"""

import sqlalchemy as sa
from alembic import op

revision = "008"
down_revision = "007"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column("oficinas", sa.Column("endereco", sa.String(200), nullable=True))
    op.add_column("oficinas", sa.Column("cidade", sa.String(100), nullable=True))
    op.add_column("oficinas", sa.Column("estado", sa.String(2), nullable=True))
    op.add_column("oficinas", sa.Column("cep", sa.String(9), nullable=True))


def downgrade() -> None:
    op.drop_column("oficinas", "cep")
    op.drop_column("oficinas", "estado")
    op.drop_column("oficinas", "cidade")
    op.drop_column("oficinas", "endereco")
