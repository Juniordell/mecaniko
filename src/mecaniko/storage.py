"""File storage abstraction.

Two backends:
- LocalStorage: writes to disk (default; OK for dev, FAILS in production
  because Railway containers have an ephemeral filesystem — every deploy
  loses all uploaded photos).
- S3Storage: writes to any S3-compatible bucket (Cloudflare R2 recommended:
  zero egress cost, single global endpoint, credit-card-free at low volume).

Choose backend via env var STORAGE_BACKEND (`local` | `s3`). When `s3`,
the following must also be set:
  S3_BUCKET, S3_ENDPOINT_URL, S3_ACCESS_KEY_ID, S3_SECRET_ACCESS_KEY,
  S3_PUBLIC_BASE_URL.

The two backends store their identifier differently in the DB:
- LocalStorage stores `/uploads/{prefix}/{filename}`. FastAPI's StaticFiles
  mount serves these.
- S3Storage stores `https://{public_base_url}/{prefix}/{filename}`. The
  frontend uses these absolute URLs as-is.

Frontend `photoUrl()` already handles both shapes — DB rows from before
this refactor (paths like `os/abc/fotos/foo.jpg`) keep working through
the legacy fallback in `_photo_url`.
"""

from __future__ import annotations

import logging
import mimetypes
import os
import re
from abc import ABC, abstractmethod
from pathlib import Path

logger = logging.getLogger(__name__)


class StorageBackend(ABC):
    """A pluggable file backend used to persist uploads (photos, voz)."""

    @abstractmethod
    def save(self, content: bytes, prefix: str, filename: str) -> str:
        """Save content. Returns the URL/path to store in the DB.

        The returned value is what gets persisted on `OSTable.fotos[]` /
        `OSTable.voz_url` and what the frontend ultimately fetches.
        """

    @abstractmethod
    def delete(self, stored_url: str) -> None:
        """Best-effort delete by stored URL/path. Idempotent — never raises."""

    # ------------------------------------------------------------------
    # Backwards-compat alias so existing routes that call `save_file()`
    # don't break during the refactor.

    def save_file(self, content: bytes, prefix: str, filename: str) -> str:
        return self.save(content, prefix, filename)


_SAFE_NAME_RE = re.compile(r"[^A-Za-z0-9._-]")


def _sanitize_filename(raw: str) -> str:
    """Strip path traversal + control chars. Caller's filename can't escape
    the storage prefix or break the URL.

    `../etc/passwd` → `..etc.passwd` (still ugly but ASCII-safe and trapped
    inside the prefix dir).
    """
    cleaned = _SAFE_NAME_RE.sub("_", raw.strip().strip("/"))
    # Collapse runs of dots to a single dot (defense-in-depth)
    cleaned = re.sub(r"\.{2,}", ".", cleaned)
    return cleaned[:120] or "file"


class LocalStorage(StorageBackend):
    """Writes to disk. Pairs with `app.mount('/uploads', StaticFiles(...))`."""

    def __init__(self, base_path: str | Path) -> None:
        self.base = Path(base_path).resolve()

    def _safe_path(self, relative: str) -> Path:
        """Resolve and verify result is INSIDE self.base. Raises if not."""
        candidate = (self.base / relative).resolve()
        base_str = str(self.base)
        cand_str = str(candidate)
        if cand_str != base_str and not cand_str.startswith(base_str + os.sep):
            raise ValueError(f"path escape blocked: {relative}")
        return candidate

    def save(self, content: bytes, prefix: str, filename: str) -> str:
        # `prefix` is callsite-controlled (e.g. f"os/{os_id}/fotos") — strip
        # any traversal segments defensively. `filename` is user-controlled
        # via UploadFile.filename — sanitize hard (regex + length cap).
        clean_prefix = "/".join(
            p for p in prefix.split("/") if p and p not in (".", "..")
        )
        clean_filename = _sanitize_filename(filename)
        if not clean_prefix:
            raise ValueError("prefix must not be empty")
        if not clean_filename:
            raise ValueError("filename must not be empty")

        dest_dir = self._safe_path(clean_prefix)
        dest_dir.mkdir(parents=True, exist_ok=True)

        dest_file = self._safe_path(f"{clean_prefix}/{clean_filename}")
        dest_file.write_bytes(content)

        return f"/uploads/{clean_prefix}/{clean_filename}"

    def delete(self, stored_url: str) -> None:
        if not stored_url:
            return
        # Tolerate both new (/uploads/key) and legacy (raw key) formats.
        if stored_url.startswith("/uploads/"):
            relative = stored_url[len("/uploads/") :]
        elif stored_url.startswith(("http://", "https://")):
            return  # not ours
        else:
            relative = stored_url
        try:
            path = self._safe_path(relative)
        except ValueError:
            logger.warning("LocalStorage.delete blocked path escape: %s", stored_url)
            return
        try:
            if path.exists():
                path.unlink()
        except Exception:
            logger.warning("LocalStorage.delete failed for %s", path, exc_info=True)


class S3Storage(StorageBackend):
    """Writes to any S3-compatible bucket (R2, B2, AWS, MinIO).

    Public-read bucket model: we put the file with `public-read` ACL (or
    rely on the bucket policy if the provider — like R2 — doesn't honor
    per-object ACLs). The frontend fetches via the public CDN URL.
    """

    def __init__(
        self,
        *,
        bucket: str,
        endpoint_url: str,
        access_key_id: str,
        secret_access_key: str,
        public_base_url: str,
        region: str = "auto",
    ) -> None:
        try:
            import boto3  # noqa: F401  — proves the dep is installed
        except ImportError as exc:  # pragma: no cover
            raise RuntimeError(
                "boto3 is required for S3Storage; install with `uv add boto3`"
            ) from exc
        import boto3  # noqa: E402

        self.bucket = bucket
        self.public_base = public_base_url.rstrip("/")
        self._client = boto3.client(
            "s3",
            endpoint_url=endpoint_url,
            aws_access_key_id=access_key_id,
            aws_secret_access_key=secret_access_key,
            region_name=region,
        )

    @staticmethod
    def _content_type(filename: str) -> str:
        ct, _ = mimetypes.guess_type(filename)
        return ct or "application/octet-stream"

    def save(self, content: bytes, prefix: str, filename: str) -> str:
        # Sanitize the user-controlled filename the same way LocalStorage does
        # — the untrusted `UploadFile.filename` shouldn't put control chars or
        # traversal segments into the object key.
        clean_prefix = "/".join(
            p for p in prefix.strip().split("/") if p and p not in (".", "..")
        )
        filename = _sanitize_filename(filename)
        if not clean_prefix:
            raise ValueError("prefix must not be empty")
        if not filename:
            raise ValueError("filename must not be empty")
        key = f"{clean_prefix}/{filename}"

        self._client.put_object(
            Bucket=self.bucket,
            Key=key,
            Body=content,
            ContentType=self._content_type(filename),
            CacheControl="public, max-age=31536000, immutable",
        )

        return f"{self.public_base}/{key}"

    def delete(self, stored_url: str) -> None:
        if not stored_url or not stored_url.startswith(self.public_base):
            return  # not ours, ignore
        key = stored_url[len(self.public_base) + 1 :]
        try:
            self._client.delete_object(Bucket=self.bucket, Key=key)
        except Exception:
            logger.warning("S3Storage.delete failed for key=%s", key, exc_info=True)


def make_storage(settings) -> StorageBackend:
    """Factory: chooses backend from settings.

    Defaults to `local` (filesystem at settings.storage_path). Set
    STORAGE_BACKEND=s3 in production along with the S3_* env vars.
    """
    if getattr(settings, "storage_backend", "local") == "s3":
        missing = [
            name
            for name in (
                "s3_bucket",
                "s3_endpoint_url",
                "s3_access_key_id",
                "s3_secret_access_key",
                "s3_public_base_url",
            )
            if not getattr(settings, name, None)
        ]
        if missing:
            raise RuntimeError(
                "STORAGE_BACKEND=s3 requires: "
                + ", ".join(name.upper() for name in missing)
            )
        return S3Storage(
            bucket=settings.s3_bucket,
            endpoint_url=settings.s3_endpoint_url,
            access_key_id=settings.s3_access_key_id,
            secret_access_key=settings.s3_secret_access_key,
            public_base_url=settings.s3_public_base_url,
            region=getattr(settings, "s3_region", "auto"),
        )
    return LocalStorage(settings.storage_path)


# ---------------------------------------------------------------------------
# Backwards-compat alias. Tests + older callers still import `Storage`.
# ---------------------------------------------------------------------------
Storage = LocalStorage
