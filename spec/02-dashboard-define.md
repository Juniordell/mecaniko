# Phase 2 — Define: Business Dashboard (Module 6)

> Author: Nelson Dell · May 2026

---

## Clarity Score: 15/15

| Dimension | Score | Notes |
|-----------|-------|-------|
| Problem clarity | 3/3 | KPIs, data sources, computation rules clear |
| User clarity | 3/3 | Owner, read-only, no interaction |
| Scope clarity | 3/3 | No filters, no export, no time series |
| Data clarity | 3/3 | All fields, types, join paths defined |
| Success clarity | 3/3 | Every KPI has a measurable AC |

---

## Requirements

### Functional

**FR-01** — `GET /api/dashboard` SHALL return a `DashboardResponse` for the current oficina.
"This month" = `criado_em >= first day of current UTC month` and `< now()`.
"Last month" = `criado_em >= first day of previous month` and `< first day of current month`.

**FR-02** — Revenue KPIs from OS where `status = "pago"`:
- `faturamento_mes` = `SUM(total)` this month
- `faturamento_mes_anterior` = `SUM(total)` last month
- `ticket_medio` = `faturamento_mes / COUNT(paid OS this month)`, or `0.00` if none
- `total_mao_obra_mes` = `SUM(total_mao_obra)` this month
- `total_pecas_mes` = `SUM(total_pecas)` this month

**FR-03** — Pipeline KPIs (no date filter):
- `os_abertas` = COUNT where `status IN ("rascunho", "aguardando_aprovacao", "aprovada")`
- `os_em_andamento` = COUNT where `status = "em_andamento"`
- `os_concluidas_mes` = COUNT where `status IN ("concluida", "pago")` AND `criado_em` in this month

**FR-04** — `top_clientes`: top 5 clients by total paid spend all time.
Join `ordens_servico → veiculos → clientes` where status='pago'.
Group by `cliente_id`, include `cliente_nome`, `total_gasto`, `total_os`. Sort DESC.

**FR-05** — `servicos_mes`: count per `tipo_servico` this month (all statuses).
NULL tipo_servico mapped to `"sem_categoria"`. Sorted DESC by `total_os`.

**FR-06** — Response includes `periodo_inicio` and `periodo_fim` (exact UTC boundaries).

**FR-07** — `DashboardRepository.get_dashboard(session, oficina_id)` executes all queries and returns `DashboardData`. Route assembles `DashboardResponse`.

### Non-functional

**NFR-01** — Responds in < 2s for up to 500 clients and 2000 OS.
**NFR-02** — All queries scoped to `oficina_id`.
**NFR-03** — Read-only — no writes.

---

## Data models

```python
class TopCliente(BaseModel):
    cliente_id: UUID
    cliente_nome: str
    total_gasto: Decimal
    total_os: int

class TipoServicoItem(BaseModel):
    tipo_servico: str
    total_os: int

class DashboardResponse(BaseModel):
    faturamento_mes: Decimal
    faturamento_mes_anterior: Decimal
    ticket_medio: Decimal
    total_mao_obra_mes: Decimal
    total_pecas_mes: Decimal
    os_abertas: int
    os_em_andamento: int
    os_concluidas_mes: int
    top_clientes: list[TopCliente]
    servicos_mes: list[TipoServicoItem]
    periodo_inicio: datetime
    periodo_fim: datetime
```

---

## API contract

### GET /api/dashboard
- Auth: `get_current_oficina`
- Response 200: `DashboardResponse`

---

## Acceptance criteria

**FR-02:** Given 2 paid OS this month with totals 100.00 and 200.00 → `faturamento_mes=300.00`, `ticket_medio=150.00`.
**FR-02:** Given 0 paid OS this month → `faturamento_mes=0.00`, `ticket_medio=0.00`.
**FR-03:** Given 3 OS in `rascunho` and 1 in `aguardando_aprovacao` → `os_abertas=4`.
**FR-04:** Client A: 2 paid OS totalling 500, Client B: 1 paid OS of 600 → `top_clientes[0]` is Client B.
**FR-05:** 3 OS with `tipo_servico=motor`, 1 with NULL → `servicos_mes` has `motor:3` and `sem_categoria:1`.
**FR-06:** Request on 2026-05-15 → `periodo_inicio=2026-05-01T00:00:00Z`.

---

## Files

| File | Action |
|------|--------|
| `src/mecaniko/dashboard/__init__.py` | NEW |
| `src/mecaniko/dashboard/models.py` | NEW |
| `src/mecaniko/dashboard/repository.py` | NEW |
| `src/mecaniko/dashboard/routes.py` | NEW |
| `src/mecaniko/api/main.py` | Add `include_router(dashboard_router)` |
| `tests/dashboard/__init__.py` | NEW |
| `tests/dashboard/test_repository.py` | NEW |
| `tests/dashboard/test_routes.py` | NEW |
