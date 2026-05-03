FROM python:3.11-slim

WORKDIR /app

RUN pip install uv --quiet

COPY pyproject.toml uv.lock ./
RUN uv sync --no-dev --frozen

COPY src/ src/

CMD uv run uvicorn mecaniko.api.main:app --host 0.0.0.0 --port ${PORT:-8000}
