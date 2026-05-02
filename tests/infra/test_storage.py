"""Failing tests for src.mecaniko.storage.Storage.

These tests are RED by design — the module src.mecaniko.storage does not
exist yet.  Every test in this file will fail with ImportError until the
implementer creates that module.
"""

import pytest
from mecaniko.storage import Storage


class TestSaveFile:
    """Storage.save_file() behaviour under normal and edge-case conditions."""

    def test_save_file_writes_bytes_to_correct_path(self, tmp_path):
        storage = Storage(storage_path=str(tmp_path))
        content = b"binary payload"
        result = storage.save_file(content=content, prefix="invoices", filename="inv001.pdf")

        expected_file = tmp_path / "invoices" / "inv001.pdf"
        assert expected_file.exists()
        assert expected_file.read_bytes() == content
        assert result == "invoices/inv001.pdf"

    def test_save_file_returns_relative_path_as_string(self, tmp_path):
        storage = Storage(storage_path=str(tmp_path))
        result = storage.save_file(content=b"data", prefix="photos", filename="img.jpg")

        assert isinstance(result, str)
        assert result == "photos/img.jpg"

    def test_save_file_creates_missing_directory(self, tmp_path):
        """The subdirectory must be created automatically if it does not exist."""
        storage = Storage(storage_path=str(tmp_path))
        subdir = tmp_path / "new_prefix"
        assert not subdir.exists()

        storage.save_file(content=b"x", prefix="new_prefix", filename="file.txt")

        assert subdir.is_dir()

    def test_save_file_overwrites_existing_file(self, tmp_path):
        """A second save with the same path replaces the first content."""
        storage = Storage(storage_path=str(tmp_path))
        storage.save_file(content=b"first", prefix="docs", filename="a.txt")
        storage.save_file(content=b"second", prefix="docs", filename="a.txt")

        stored = (tmp_path / "docs" / "a.txt").read_bytes()
        assert stored == b"second"

    def test_save_file_supports_nested_prefix(self, tmp_path):
        """Prefix may contain path separators to create nested directories."""
        storage = Storage(storage_path=str(tmp_path))
        result = storage.save_file(
            content=b"nested", prefix="2024/april", filename="report.csv"
        )

        assert (tmp_path / "2024" / "april" / "report.csv").exists()
        assert result == "2024/april/report.csv"


class TestSaveFileValidation:
    """Storage.save_file() must raise ValueError for invalid inputs."""

    def test_raises_value_error_for_empty_filename(self, tmp_path):
        storage = Storage(storage_path=str(tmp_path))
        with pytest.raises(ValueError, match="filename"):
            storage.save_file(content=b"data", prefix="docs", filename="")

    def test_raises_value_error_for_empty_prefix(self, tmp_path):
        storage = Storage(storage_path=str(tmp_path))
        with pytest.raises(ValueError, match="prefix"):
            storage.save_file(content=b"data", prefix="", filename="file.txt")

    def test_raises_value_error_for_whitespace_only_filename(self, tmp_path):
        """A filename containing only whitespace is effectively empty."""
        storage = Storage(storage_path=str(tmp_path))
        with pytest.raises(ValueError, match="filename"):
            storage.save_file(content=b"data", prefix="docs", filename="   ")

    def test_raises_value_error_for_whitespace_only_prefix(self, tmp_path):
        storage = Storage(storage_path=str(tmp_path))
        with pytest.raises(ValueError, match="prefix"):
            storage.save_file(content=b"data", prefix="   ", filename="file.txt")


class TestStorageInit:
    """Storage must be constructable from a storage_path string."""

    def test_storage_accepts_string_path(self, tmp_path):
        storage = Storage(storage_path=str(tmp_path))
        assert storage is not None

    def test_storage_accepts_pathlib_path(self, tmp_path):
        """Implementers may accept pathlib.Path in addition to str."""
        storage = Storage(storage_path=tmp_path)
        assert storage is not None
