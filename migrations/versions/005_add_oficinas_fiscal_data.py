"""add inscricao_municipal and municipio_codigo_ibge to oficinas

Revision ID: 005
Revises: 004
Create Date: 2026-05-05
"""

import sqlalchemy as sa
from alembic import op

revision = "005"
down_revision = "004"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column("oficinas", sa.Column("inscricao_municipal", sa.String(20), nullable=True))
    op.add_column("oficinas", sa.Column("municipio_codigo_ibge", sa.String(10), nullable=True))


def downgrade() -> None:
    op.drop_column("oficinas", "municipio_codigo_ibge")
    op.drop_column("oficinas", "inscricao_municipal")
