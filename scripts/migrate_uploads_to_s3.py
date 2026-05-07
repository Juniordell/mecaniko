"""One-shot migration: lift existing local uploads to S3-compatible storage.

Run this AFTER you've configured the S3_* env vars on the deploy target,
but BEFORE flipping STORAGE_BACKEND from `local` to `s3`. The script:

1. Reads `OSTable.fotos[]` and `OSTable.voz_url` for every OS in the DB.
2. For each entry that points at the local disk
   (path like `/uploads/...` or a bare relative path), opens the file
   from `STORAGE_PATH`, uploads it to the bucket under the same key, and
   writes the new HTTPS URL back to the DB.
3. Skips anything that's already an absolute URL — re-running is safe.
4. Reports counts at the end.

Requires the same env vars `make_storage(...)` consumes:
  STORAGE_PATH        (where the local files currently live; default ./uploads)
  S3_BUCKET, S3_ENDPOINT_URL, S3_ACCESS_KEY_ID, S3_SECRET_ACCESS_KEY,
  S3_PUBLIC_BASE_URL.

Run from the repo root:
  uv run python scripts/migrate_uploads_to_s3.py [--dry-run]
"""

from __future__ import annotations

import argparse
import asyncio
import logging
import sys
from pathlib import Path

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine

from mecaniko.config import get_settings
from mecaniko.os.db import OSTable
from mecaniko.storage import LocalStorage, S3Storage

logging.basicConfig(level=logging.INFO, format="%(message)s")
log = logging.getLogger("migrate")


def _is_absolute(url: str | None) -> bool:
    return bool(url and url.startswith(("http://", "https://")))


def _is_local(url: str | None) -> bool:
    if not url:
        return False
    return not _is_absolute(url)


def _to_disk_path(local_storage: LocalStorage, stored_url: str) -> Path:
    if stored_url.startswith("/uploads/"):
        relative = stored_url[len("/uploads/") :]
    else:
        relative = stored_url
    return local_storage.base / relative


def _key_from_url(stored_url: str) -> str:
    """Convert stored URL → S3 key. Mirrors LocalStorage / S3Storage layout."""
    if stored_url.startswith("/uploads/"):
        return stored_url[len("/uploads/") :]
    return stored_url


async def migrate(dry_run: bool) -> int:
    settings = get_settings()

    if settings.storage_backend == "s3":
        log.warning(
            "STORAGE_BACKEND already set to s3 — running anyway. "
            "Make sure you really want to re-migrate."
        )

    if not all(
        getattr(settings, k, None)
        for k in (
            "s3_bucket",
            "s3_endpoint_url",
            "s3_access_key_id",
            "s3_secret_access_key",
            "s3_public_base_url",
        )
    ):
        log.error("S3_* env vars are not set. See script docstring.")
        return 2

    local = LocalStorage(settings.storage_path)
    s3 = S3Storage(
        bucket=settings.s3_bucket,
        endpoint_url=settings.s3_endpoint_url,
        access_key_id=settings.s3_access_key_id,
        secret_access_key=settings.s3_secret_access_key,
        public_base_url=settings.s3_public_base_url,
        region=settings.s3_region,
    )

    engine = create_async_engine(settings.database_url, echo=False)
    Session = async_sessionmaker(engine, expire_on_commit=False)

    moved = 0
    skipped_absolute = 0
    skipped_missing = 0

    async with Session() as session:  # type: AsyncSession
        result = await session.execute(select(OSTable))
        rows = list(result.scalars().all())
        log.info("Scanning %d OS rows…", len(rows))

        for row in rows:
            changed = False
            new_fotos: list[str] = []
            for url in row.fotos or []:
                if _is_absolute(url):
                    new_fotos.append(url)
                    skipped_absolute += 1
                    continue
                disk_path = _to_disk_path(local, url)
                if not disk_path.exists():
                    log.warning("  missing on disk: %s (OS %s)", disk_path, row.numero)
                    new_fotos.append(url)  # leave as-is rather than 404
                    skipped_missing += 1
                    continue
                key = _key_from_url(url)
                prefix, _, filename = key.rpartition("/")
                if dry_run:
                    log.info("  [dry] would upload %s → %s", disk_path, key)
                    new_fotos.append(url)
                else:
                    new_url = s3.save(disk_path.read_bytes(), prefix, filename)
                    log.info("  uploaded %s → %s", disk_path, new_url)
                    new_fotos.append(new_url)
                    changed = True
                moved += 1

            if changed:
                row.fotos = new_fotos

            voz = row.voz_url
            if voz and _is_local(voz):
                disk_path = _to_disk_path(local, voz)
                if not disk_path.exists():
                    log.warning("  missing voz on disk: %s (OS %s)", disk_path, row.numero)
                    skipped_missing += 1
                else:
                    key = _key_from_url(voz)
                    prefix, _, filename = key.rpartition("/")
                    if dry_run:
                        log.info("  [dry] would upload voz %s → %s", disk_path, key)
                    else:
                        new_url = s3.save(disk_path.read_bytes(), prefix, filename)
                        log.info("  uploaded voz %s → %s", disk_path, new_url)
                        row.voz_url = new_url
                        changed = True
                    moved += 1

        if not dry_run:
            await session.commit()

    await engine.dispose()

    log.info("\n--- summary ---")
    log.info("uploaded:        %d", moved)
    log.info("skipped (already absolute): %d", skipped_absolute)
    log.info("skipped (missing on disk):  %d", skipped_missing)
    if dry_run:
        log.info("(dry run — DB was not modified)")
    return 0


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--dry-run", action="store_true", help="don't upload or write DB")
    args = parser.parse_args()
    sys.exit(asyncio.run(migrate(dry_run=args.dry_run)))
