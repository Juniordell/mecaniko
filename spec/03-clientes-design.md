# Phase 3 — Design: Client & Vehicle (Module 2)

> Author: Nelson Dell · May 2026

---

## Component diagram

```
┌──────────────────────────────────────────────────────────┐
│  FastAPI clientes router (clientes/routes.py)            │
│                                                          │
│  GET /api/clientes            ──► ClienteRepository      │
│  GET /api/clientes/retorno    ──► .list_with_stats()     │
│  GET /api/clientes/{id}       ──► .get_with_vehicles()   │
│  PUT /api/clientes/{id}       ──► .update()              │
│  GET /api/veiculos/{placa}    ──► VeiculoRepository      │
│  POST /api/veiculos           ──► .find_by_placa_with_history()
│                                   .create_for_oficina()  │
│                                                          │
│  !! Route order matters:                                 │
│     /clientes/retorno BEFORE /clientes/{id}              │
│     (FastAPI matches first; "retorno" ≠ UUID)            │
│                                                          │
│  Modified: os/routes.py ──► OSService.criar_os           │
│              body.nome_cliente ──► ClienteRepository     │
└──────────────────────────────────────────────────────────┘
```

---

## Data flow

### GET /api/clientes (and /retorno)
```
Route handler
  → ClienteRepository.list_with_stats(session, oficina_id)
      JOIN clientes → veiculos → ordens_servico (status=concluida for MAX)
      returns list of (ClienteTable, total_veiculos, total_os, ultima_visita)
  → route builds ClienteListItem per row
      dias_desde = (today - ultima_visita.date()).days if ultima_visita else None
  → /retorno: filter dias > 90 OR dias is None; sort desc nulls-last
```

### GET /api/veiculos/{placa}
```
Route handler
  → normalize placa (upper, strip - and spaces)
  → VeiculoRepository.find_by_placa_with_history(session, placa, oficina_id)
      SELECT veiculo + cliente + all OS ORDER BY criado_em DESC
      uses selectinload / joined load
  → route builds VeiculoHistoricoResponse
      ultima_visita = max criado_em of OS where status=concluida
```

### GET /api/clientes/{id}
```
Route handler
  → ClienteRepository.get_with_vehicles(session, id, oficina_id)
      returns ClienteTable + list[(VeiculoTable, total_os, ultima_visita)]
      each vehicle's ultima_visita = max concluida OS for that vehicle
  → route builds ClienteDetalheResponse
```

### POST /api/os (updated)
```
body.nome_cliente (optional)
  → os/routes.py passes nome_cliente to OSService.criar_os
  → OSService: if cliente is new AND nome_cliente is set → use nome_cliente
                if cliente is new AND nome_cliente is None → use telefone
                if cliente exists → nome_cliente ignored
```

---

## File manifest

### New files

| File | Responsibility |
|------|----------------|
| `src/mecaniko/clientes/routes.py` | All 6 clientes/veiculos routes; route order: `/retorno` before `/{id}` |
| `tests/clientes/test_routes.py` | FastAPI route tests — covers all 6 endpoints and edge cases |

### Modified files

| File | Change |
|------|--------|
| `src/mecaniko/clientes/models.py` | Add `AtualizarClienteRequest`, `CriarVeiculoRequest`, `OSResumo`, `VeiculoHistoricoResponse`, `VeiculoResumo`, `ClienteListItem`, `ClienteDetalheResponse` |
| `src/mecaniko/clientes/repository.py` | Add `ClienteRepository.list_with_stats`, `.get_with_vehicles`, `.update`; add `VeiculoRepository.find_by_placa_with_history`, `.create_for_oficina` (raises on duplicate placa) |
| `src/mecaniko/os/models.py` | Add `nome_cliente: str \| None = None` to `CriarOSRequest` |
| `src/mecaniko/os/service.py` | `criar_os` accepts `nome_cliente`; passes to `ClienteRepository.create` when client is new |
| `src/mecaniko/os/routes.py` | Pass `body.nome_cliente` to `svc.criar_os` |
| `src/mecaniko/api/main.py` | `from mecaniko.clientes.routes import router as clientes_router` + `app.include_router(clientes_router)` |
| `tests/clientes/test_repository.py` | Add tests for `list_with_stats`, `get_with_vehicles`, `find_by_placa_with_history`, `create_for_oficina` |

---

## Key interfaces

### `clientes/repository.py` additions

```python
# Return type for aggregate queries — avoids raw tuple ambiguity
from dataclasses import dataclass

@dataclass
class ClienteStats:
    cliente: ClienteTable
    total_veiculos: int
    total_os: int
    ultima_visita: datetime | None   # latest concluida OS across all vehicles

@dataclass
class VeiculoStats:
    veiculo: VeiculoTable
    total_os: int
    ultima_visita: datetime | None

class ClienteRepository:
    ...
    async def list_with_stats(
        self, session: AsyncSession, oficina_id: UUID
    ) -> list[ClienteStats]: ...

    async def get_with_vehicles(
        self, session: AsyncSession, id: UUID, oficina_id: UUID
    ) -> tuple[ClienteTable, list[VeiculoStats]] | None: ...

    async def update(
        self, session: AsyncSession, id: UUID, *, nome: str, email: str | None
    ) -> ClienteTable | None: ...

class VeiculoRepository:
    ...
    async def find_by_placa_with_history(
        self, session: AsyncSession, placa: str, oficina_id: UUID
    ) -> tuple[VeiculoTable, ClienteTable, list[OSTable]] | None: ...

    async def create_for_oficina(
        self, session: AsyncSession, *, placa, marca, modelo, ano, cor,
        cliente_id: UUID, oficina_id: UUID
    ) -> VeiculoTable: ...
    # raises ValueError("Placa já cadastrada nesta oficina") on duplicate
```

### `list_with_stats` SQL shape (SQLAlchemy core)

```python
# Subquery: latest concluida OS per cliente (via veiculo)
# Main query: LEFT JOIN clientes → veiculos → ordens_servico
# GROUP BY clientes.id
# Returns: (ClienteTable, total_veiculos, total_os, ultima_visita)
```

### `clientes/routes.py` structure

```python
router = APIRouter(prefix="/api")

@router.get("/clientes")           # FR-02
@router.get("/clientes/retorno")   # FR-03  ← MUST come before /{id}
@router.get("/clientes/{id}")      # FR-04
@router.put("/clientes/{id}")      # FR-05
@router.post("/veiculos", status_code=201)  # FR-06
@router.get("/veiculos/{placa}")   # FR-01
```

---

## Dependencies

No new packages. All queries use existing SQLAlchemy async + Pydantic v2.

---

## Migration

No new tables. Existing `clientes`, `veiculos`, and `ordens_servico` tables are sufficient.

---

## Setup steps

1. `uv sync` — no new packages, just verify
2. `uv run alembic upgrade head` — no new migration, but 002 must be applied for lembretes_revisao
