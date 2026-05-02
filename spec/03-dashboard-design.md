# Phase 3 — Design: Business Dashboard (Module 6)

> Author: Nelson Dell · May 2026

---

## Component diagram

```
┌──────────────────────────────────────────────────────────┐
│  dashboard/routes.py                                     │
│                                                          │
│  GET /api/dashboard                                      │
│    → DashboardRepository.get_dashboard(session, id)      │
│    → compute ticket_medio = faturamento / count (or 0)   │
│    → map NULL tipo_servico → "sem_categoria"             │
│    → return DashboardResponse (200)                      │
└──────────────────────────────────────────────────────────┘

DashboardRepository — 5 queries
  Q1: revenue this month  (SUM total/mao_obra/pecas + COUNT, status=pago)
  Q2: revenue last month  (SUM total, status=pago)
  Q3: pipeline counts     (GROUP BY status, filter in Python)
  Q4: top 5 clients       (JOIN os→veiculos→clientes, status=pago, LIMIT 5)
  Q5: service type mix    (GROUP BY tipo_servico, this month)
```

---

## Data flow

```
GET /api/dashboard
  → get_current_oficina [auth]
  → get_session [DB]
  → DashboardRepository.get_dashboard(session, oficina_id)
      periodo_inicio = date(year, month, 1) at 00:00 UTC this month
      periodo_fim    = datetime.now(UTC)
      ant_inicio     = first day of previous month UTC

      Q1: SELECT SUM(total), SUM(total_mao_obra), SUM(total_pecas), COUNT(*)
          FROM ordens_servico
          WHERE oficina_id=X AND status='pago'
          AND criado_em >= periodo_inicio AND criado_em < periodo_fim

      Q2: SELECT SUM(total)
          FROM ordens_servico
          WHERE oficina_id=X AND status='pago'
          AND criado_em >= ant_inicio AND criado_em < periodo_inicio

      Q3: SELECT status, COUNT(*)
          FROM ordens_servico WHERE oficina_id=X
          GROUP BY status

      Q4: SELECT c.id, c.nome, SUM(os.total), COUNT(os.id)
          FROM ordens_servico os
          JOIN veiculos v ON os.veiculo_id = v.id
          JOIN clientes c ON v.cliente_id = c.id
          WHERE os.oficina_id=X AND os.status='pago'
          GROUP BY c.id, c.nome
          ORDER BY SUM(os.total) DESC LIMIT 5

      Q5: SELECT tipo_servico, COUNT(*)
          FROM ordens_servico
          WHERE oficina_id=X
          AND criado_em >= periodo_inicio AND criado_em < periodo_fim
          GROUP BY tipo_servico

  → returns DashboardData
  → route assembles DashboardResponse
```

---

## File manifest

### New files

| File | Responsibility |
|------|----------------|
| `src/mecaniko/dashboard/__init__.py` | Empty package marker |
| `src/mecaniko/dashboard/models.py` | `TopCliente`, `TipoServicoItem`, `DashboardResponse` |
| `src/mecaniko/dashboard/repository.py` | `DashboardData` dataclass + `DashboardRepository.get_dashboard` |
| `src/mecaniko/dashboard/routes.py` | `GET /api/dashboard` route |
| `tests/dashboard/__init__.py` | Empty package marker |
| `tests/dashboard/test_repository.py` | In-memory SQLite aggregate tests |
| `tests/dashboard/test_routes.py` | Route tests with mocked repository |

### Modified files

| File | Change |
|------|--------|
| `src/mecaniko/api/main.py` | `include_router(dashboard_router)` |

---

## Key interfaces

### `dashboard/repository.py`

```python
_OPEN_STATUSES = {"rascunho", "aguardando_aprovacao", "aprovada"}

@dataclass
class DashboardData:
    faturamento_mes: Decimal
    faturamento_mes_anterior: Decimal
    total_mao_obra_mes: Decimal
    total_pecas_mes: Decimal
    os_count_pago_mes: int
    os_abertas: int
    os_em_andamento: int
    os_concluidas_mes: int
    top_clientes: list[tuple[UUID, str, Decimal, int]]
    servicos_mes: list[tuple[str | None, int]]
    periodo_inicio: datetime
    periodo_fim: datetime

class DashboardRepository:
    async def get_dashboard(
        self, session: AsyncSession, oficina_id: UUID
    ) -> DashboardData: ...
```

### `dashboard/routes.py`

```python
router = APIRouter(prefix="/api")

@router.get("/dashboard", response_model=DashboardResponse)
async def get_dashboard(
    oficina: Oficina = Depends(get_current_oficina),
    session: AsyncSession = Depends(get_session),
) -> DashboardResponse: ...
```

---

## Dependencies

No new packages.

## Migration

No new tables.
