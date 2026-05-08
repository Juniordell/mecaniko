"""Repository for password_reset_tokens.

Tokens are issued as plaintext UUIDs and stored as SHA-256 digests. On
validation, the route hashes the incoming token and looks it up by digest.
This means a DB leak still doesn't expose live reset links.
"""

from datetime import datetime, timedelta, timezone
from hashlib import sha256
from uuid import UUID, uuid4

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from mecaniko.auth_reset.db import PasswordResetTokenTable

TOKEN_TTL = timedelta(hours=1)


def hash_token(plaintext: str) -> str:
    return sha256(plaintext.encode("utf-8")).hexdigest()


class PasswordResetRepository:
    async def create_for_user(
        self,
        session: AsyncSession,
        user_id: UUID,
        *,
        ttl: timedelta = TOKEN_TTL,
    ) -> tuple[str, PasswordResetTokenTable]:
        """Generate a one-shot token. Returns (plaintext, row).

        Caller emails the plaintext; only the hash is persisted.
        """
        plaintext = str(uuid4())
        now = datetime.now(timezone.utc)
        row = PasswordResetTokenTable(
            id=uuid4(),
            user_id=user_id,
            token_hash=hash_token(plaintext),
            expires_at=now + ttl,
            used_at=None,
            criado_em=now,
        )
        session.add(row)
        await session.commit()
        return plaintext, row

    async def find_active_by_token(
        self, session: AsyncSession, plaintext: str
    ) -> PasswordResetTokenTable | None:
        """Lookup a token by plaintext. Returns None if missing, expired, used."""
        digest = hash_token(plaintext)
        result = await session.execute(
            select(PasswordResetTokenTable).where(
                PasswordResetTokenTable.token_hash == digest
            )
        )
        row = result.scalar_one_or_none()
        if row is None:
            return None
        if row.used_at is not None:
            return None
        if row.expires_at < datetime.now(timezone.utc):
            return None
        return row

    async def mark_used(
        self, session: AsyncSession, row: PasswordResetTokenTable
    ) -> None:
        row.used_at = datetime.now(timezone.utc)
        await session.commit()

    async def delete_expired(self, session: AsyncSession) -> int:
        """Cleanup helper. Returns number of rows deleted. (Optional cron.)"""
        result = await session.execute(
            select(PasswordResetTokenTable).where(
                PasswordResetTokenTable.expires_at < datetime.now(timezone.utc)
            )
        )
        rows = list(result.scalars().all())
        for r in rows:
            await session.delete(r)
        await session.commit()
        return len(rows)
