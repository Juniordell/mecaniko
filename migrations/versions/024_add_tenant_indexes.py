"""add indexes on oficina_id / os_id foreign keys

Every tenant-scoped list query filters `WHERE oficina_id = ?`, but several
tables had no usable single-column index for it — clientes/veiculos only had
composite indexes led by telefone/placa, and despesas/mecanicos/agendamentos/
pecas_estoque had none. Postgres also does not auto-index foreign keys, so the
per-OS selectinload of itens/lembretes did a scan. These are additive, safe
indexes; without them the tenant queries degrade to full-table scans as row
counts grow.

`CREATE INDEX IF NOT EXISTS` keeps the migration idempotent even where a fresh
DB was bootstrapped via metadata.create_all (both Postgres and SQLite support
the clause).

Revision ID: 024
Revises: 023
Create Date: 2026-07-14
"""

from alembic import op

revision = "024"
down_revision = "023"
branch_labels = None
depends_on = None

# (index name, table, column)
_INDEXES = [
    ("ix_clientes_oficina_id", "clientes", "oficina_id"),
    ("ix_veiculos_oficina_id", "veiculos", "oficina_id"),
    ("ix_despesas_oficina_id", "despesas", "oficina_id"),
    ("ix_mecanicos_oficina_id", "mecanicos", "oficina_id"),
    ("ix_agendamentos_oficina_id", "agendamentos", "oficina_id"),
    ("ix_pecas_estoque_oficina_id", "pecas_estoque", "oficina_id"),
    ("ix_itens_os_os_id", "itens_os", "os_id"),
    ("ix_lembretes_revisao_os_id", "lembretes_revisao", "os_id"),
]


def upgrade() -> None:
    for name, table, column in _INDEXES:
        op.execute(f'CREATE INDEX IF NOT EXISTS "{name}" ON "{table}" ("{column}")')


def downgrade() -> None:
    for name, _table, _column in _INDEXES:
        op.execute(f'DROP INDEX IF EXISTS "{name}"')
