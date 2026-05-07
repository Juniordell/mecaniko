"""add horario_inicio, horario_fim, dias_funcionamento to oficinas

Revision ID: 010
Revises: 009
Create Date: 2026-05-06
"""

import sqlalchemy as sa
from alembic import op

revision = "010"
down_revision = "009"
branch_labels = None
depends_on = None


def upgrade() -> None:
    # 24-hour HH:MM strings (e.g. "08:00", "18:00"). Null = use default 08-18.
    op.add_column("oficinas", sa.Column("horario_inicio", sa.String(5), nullable=True))
    op.add_column("oficinas", sa.Column("horario_fim", sa.String(5), nullable=True))
    # Comma-separated weekday numbers, ISO Monday=1..Sunday=7. Null = "1,2,3,4,5,6".
    op.add_column("oficinas", sa.Column("dias_funcionamento", sa.String(20), nullable=True))


def downgrade() -> None:
    op.drop_column("oficinas", "dias_funcionamento")
    op.drop_column("oficinas", "horario_fim")
    op.drop_column("oficinas", "horario_inicio")
