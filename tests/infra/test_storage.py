"""Tests for `LocalStorage` (alias `Storage`) — disk-backed file backend.

After the storage refactor (Sprint #6 / S3 migration), `save()` returns a
URL/path that the frontend can consume directly. For LocalStorage this is
`/uploads/{prefix}/{filename}` so that FastAPI's StaticFiles mount serves it.
"""

import pytest
from mecaniko.storage import Storage


class TestSaveFile:
    """LocalStorage.save() behaviour under normal and edge-case conditions."""

    def test_save_file_writes_bytes_to_correct_path(self, tmp_path):
        storage = Storage(storage_path=str(tmp_path))
        content = b"binary payload"
        result = storage.save(content=content, prefix="invoices", filename="inv001.pdf")

        expected_file = tmp_path / "invoices" / "inv001.pdf"
        assert expected_file.exists()
        assert expected_file.read_bytes() == content
        assert result == "/uploads/invoices/inv001.pdf"

    def test_save_file_returns_relative_path_as_string(self, tmp_path):
        storage = Storage(storage_path=str(tmp_path))
        result = storage.save(content=b"data", prefix="photos", filename="img.jpg")

        assert isinstance(result, str)
        assert result == "/uploads/photos/img.jpg"

    def test_save_file_creates_missing_directory(self, tmp_path):
        """The subdirectory must be created automatically if it does not exist."""
        storage = Storage(storage_path=str(tmp_path))
        subdir = tmp_path / "new_prefix"
        assert not subdir.exists()

        storage.save(content=b"x", prefix="new_prefix", filename="file.txt")

        assert subdir.is_dir()

    def test_save_file_overwrites_existing_file(self, tmp_path):
        """A second save with the same path replaces the first content."""
        storage = Storage(storage_path=str(tmp_path))
        storage.save(content=b"first", prefix="docs", filename="a.txt")
        storage.save(content=b"second", prefix="docs", filename="a.txt")

        stored = (tmp_path / "docs" / "a.txt").read_bytes()
        assert stored == b"second"

    def test_save_file_supports_nested_prefix(self, tmp_path):
        """Prefix may contain path separators to create nested directories."""
        storage = Storage(storage_path=str(tmp_path))
        result = storage.save(
            content=b"nested", prefix="2024/april", filename="report.csv"
        )

        assert (tmp_path / "2024" / "april" / "report.csv").exists()
        assert result == "/uploads/2024/april/report.csv"

    def test_save_file_alias_still_works_for_backwards_compat(self, tmp_path):
        """Older callers may still use save_file(); it must alias save()."""
        storage = Storage(storage_path=str(tmp_path))
        result = storage.save_file(content=b"x", prefix="legacy", filename="x.bin")
        assert result == "/uploads/legacy/x.bin"

    def test_delete_removes_file(self, tmp_path):
        storage = Storage(storage_path=str(tmp_path))
        url = storage.save(content=b"y", prefix="cleanup", filename="y.bin")
        assert (tmp_path / "cleanup" / "y.bin").exists()
        storage.delete(url)
        assert not (tmp_path / "cleanup" / "y.bin").exists()

    def test_delete_is_idempotent_on_missing_file(self, tmp_path):
        """delete() of a path that doesn't exist must not raise."""
        storage = Storage(storage_path=str(tmp_path))
        storage.delete("/uploads/never/existed.bin")  # must not raise
        storage.delete("https://other-bucket.example.com/x.jpg")  # not ours, skip


class TestSaveFileValidation:
    """Storage.save_file() must raise ValueError for invalid inputs."""

    def test_raises_value_error_for_empty_filename(self, tmp_path):
        storage = Storage(storage_path=str(tmp_path))
        with pytest.raises(ValueError, match="filename"):
            storage.save(content=b"data", prefix="docs", filename="")

    def test_raises_value_error_for_empty_prefix(self, tmp_path):
        storage = Storage(storage_path=str(tmp_path))
        with pytest.raises(ValueError, match="prefix"):
            storage.save(content=b"data", prefix="", filename="file.txt")

    def test_raises_value_error_for_whitespace_only_filename(self, tmp_path):
        """A filename containing only whitespace is effectively empty."""
        storage = Storage(storage_path=str(tmp_path))
        with pytest.raises(ValueError, match="filename"):
            storage.save(content=b"data", prefix="docs", filename="   ")

    def test_raises_value_error_for_whitespace_only_prefix(self, tmp_path):
        storage = Storage(storage_path=str(tmp_path))
        with pytest.raises(ValueError, match="prefix"):
            storage.save(content=b"data", prefix="   ", filename="file.txt")


class TestStorageInit:
    """Storage must be constructable from a storage_path string."""

    def test_storage_accepts_string_path(self, tmp_path):
        storage = Storage(storage_path=str(tmp_path))
        assert storage is not None

    def test_storage_accepts_pathlib_path(self, tmp_path):
        """Implementers may accept pathlib.Path in addition to str."""
        storage = Storage(storage_path=tmp_path)
        assert storage is not None
