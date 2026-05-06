#!/usr/bin/env bash
set -e

echo "▶ Running database migrations..."
uv run alembic upgrade head
echo "✓ Migrations up to date"

echo "▶ Starting API on :${PORT:-8000}"
exec uv run uvicorn mecaniko.api.main:app --host 0.0.0.0 --port "${PORT:-8000}"
