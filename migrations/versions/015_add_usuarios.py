"""add usuarios table + backfill from oficinas

Revision ID: 015
Revises: 014
Create Date: 2026-05-07
"""

from datetime import datetime, timezone
from uuid import uuid4

import sqlalchemy as sa
from alembic import op

revision = "015"
down_revision = "014"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "usuarios",
        sa.Column("id", sa.Uuid(), primary_key=True),
        sa.Column("oficina_id", sa.Uuid(), nullable=False, index=True),
        sa.Column("nome", sa.String(120), nullable=False),
        sa.Column("email", sa.String(200), nullable=False, unique=True, index=True),
        sa.Column("senha_hash", sa.String(200), nullable=False),
        sa.Column("api_key", sa.String(36), nullable=False, unique=True, index=True),
        sa.Column(
            "role", sa.String(20), nullable=False, server_default="admin"
        ),
        sa.Column("ativo", sa.Boolean(), nullable=False, server_default=sa.true()),
        sa.Column(
            "criado_em",
            sa.DateTime(timezone=True),
            nullable=False,
            server_default=sa.func.now(),
        ),
    )

    # Backfill: every existing oficina gets an admin usuario carrying the
    # same email/senha/api_key, so existing tokens keep working.
    bind = op.get_bind()
    rows = bind.execute(
        sa.text("SELECT id, nome, email, senha_hash, api_key FROM oficinas")
    ).fetchall()
    now = datetime.now(timezone.utc)
    for row in rows:
        bind.execute(
            sa.text(
                "INSERT INTO usuarios "
                "(id, oficina_id, nome, email, senha_hash, api_key, role, ativo, criado_em) "
                "VALUES (:id, :ofid, :nome, :email, :senha, :key, 'admin', :ativo, :now)"
            ),
            {
                "id": uuid4(),
                "ofid": row[0],
                "nome": row[1] or "Admin",
                "email": row[2],
                "senha": row[3],
                "key": row[4],
                "ativo": True,
                "now": now,
            },
        )


def downgrade() -> None:
    op.drop_table("usuarios")
