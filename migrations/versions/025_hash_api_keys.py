"""hash existing api_keys at rest

API keys were stored in plaintext on usuarios.api_key and oficinas.api_key and
used directly as Bearer tokens. Store only the SHA-256 digest so a DB leak
yields no usable credentials (see auth.hash_api_key).

This migration hashes the existing plaintext keys in place. It is seamless for
active sessions: a client still holds the plaintext key in localStorage, and
auth now hashes the incoming Bearer token before lookup — so the hashed stored
value still matches. The next login rotates the key (see login()).

Idempotent: a SHA-256 hex digest is 64 chars; a plaintext uuid4 key is 36.
Only rows whose api_key isn't already a 64-char digest are hashed, so a re-run
(or a row created after the code change) is left untouched.

Revision ID: 025
Revises: 024
Create Date: 2026-07-14
"""

import hashlib

import sqlalchemy as sa
from alembic import op

revision = "025"
down_revision = "024"
branch_labels = None
depends_on = None

_HASH_LEN = 64  # len(hashlib.sha256(...).hexdigest())


def _sha256_hex(value: str) -> str:
    return hashlib.sha256(value.encode()).hexdigest()


def upgrade() -> None:
    bind = op.get_bind()
    # Widen the column first — a SHA-256 hex digest is 64 chars but the column
    # was String(36) (sized for a raw uuid4). Postgres VARCHAR(36) would reject
    # the digest. SQLite doesn't enforce VARCHAR length (so the value already
    # fits) and can't ALTER COLUMN TYPE anyway, so skip the alter there.
    if bind.dialect.name != "sqlite":
        for table in ("usuarios", "oficinas"):
            op.alter_column(
                table,
                "api_key",
                type_=sa.String(64),
                existing_type=sa.String(36),
            )

    for table in ("usuarios", "oficinas"):
        rows = bind.execute(
            sa.text(f"SELECT id, api_key FROM {table} WHERE api_key IS NOT NULL")
        ).fetchall()
        for row_id, api_key in rows:
            if api_key and len(api_key) != _HASH_LEN:
                bind.execute(
                    sa.text(f"UPDATE {table} SET api_key = :h WHERE id = :id"),
                    {"h": _sha256_hex(api_key), "id": row_id},
                )


def downgrade() -> None:
    # Hashing is one-way — the plaintext keys cannot be recovered. A rollback
    # would require every user to regenerate their key. Intentional no-op.
    pass
