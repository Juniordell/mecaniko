"""add usuarios_oficinas membership table + backfill

Revision ID: 017
Revises: 016
Create Date: 2026-05-07
"""

from datetime import datetime, timezone

import sqlalchemy as sa
from alembic import op

revision = "017"
down_revision = "016"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "usuarios_oficinas",
        sa.Column("user_id", sa.Uuid(), nullable=False, index=True),
        sa.Column("oficina_id", sa.Uuid(), nullable=False, index=True),
        sa.Column("role", sa.String(20), nullable=False, server_default="admin"),
        sa.Column(
            "criado_em",
            sa.DateTime(timezone=True),
            nullable=False,
            server_default=sa.func.now(),
        ),
        sa.PrimaryKeyConstraint("user_id", "oficina_id"),
    )

    # Backfill: every existing user becomes a member of their primary oficina
    # carrying their current role. After this, the usuarios.role column is
    # treated as a "default role" and memberships are the source of truth.
    bind = op.get_bind()
    rows = bind.execute(sa.text("SELECT id, oficina_id, role FROM usuarios")).fetchall()
    now = datetime.now(timezone.utc)
    for row in rows:
        bind.execute(
            sa.text(
                "INSERT INTO usuarios_oficinas "
                "(user_id, oficina_id, role, criado_em) "
                "VALUES (:uid, :ofid, :role, :now)"
            ),
            {"uid": row[0], "ofid": row[1], "role": row[2], "now": now},
        )


def downgrade() -> None:
    op.drop_table("usuarios_oficinas")
