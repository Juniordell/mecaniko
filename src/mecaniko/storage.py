"""File storage helpers."""

from pathlib import Path


class Storage:
    def __init__(self, storage_path: str | Path) -> None:
        self.base = Path(storage_path)

    def save_file(self, content: bytes, prefix: str, filename: str) -> str:
        prefix = prefix.strip()
        filename = filename.strip()

        if not prefix:
            raise ValueError("prefix must not be empty")
        if not filename:
            raise ValueError("filename must not be empty")

        dest_dir = self.base / prefix
        dest_dir.mkdir(parents=True, exist_ok=True)

        dest_file = dest_dir / filename
        dest_file.write_bytes(content)

        return f"{prefix}/{filename}"
