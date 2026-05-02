# Phase 2 — Define: Client & Vehicle (Module 2)

> Author: Nelson Dell · May 2026

---

## Clarity Score: 15/15

| Dimension | Score | Notes |
|-----------|-------|-------|
| Problem clarity | 3/3 | nome=telefone bug + missing routes fully understood |
| User clarity | 3/3 | Mechanic (history), owner (KPI), reception (profile) |
| Scope clarity | 3/3 | Per-oficina, hardcoded 90d, no dedup |
| Data clarity | 3/3 | All response shapes defined below |
| Success clarity | 3/3 | Every FR has a measurable AC |

---

## Requirements

### Functional

**FR-01** — `GET /api/veiculos/{placa}` SHALL return the vehicle record (normalised placa) +
all OS for that plate sorted newest-first, joined with the client name and phone.
Returns 404 if the plate is not found for the current oficina.

**FR-02** — `GET /api/clientes` SHALL return all clients for the current oficina,
each enriched with `total_veiculos`, `total_os`, `ultima_visita` (latest `concluida` OS),
and `dias_desde_ultima_visita` (integer days from today, or `null` if never completed an OS).

**FR-03** — `GET /api/clientes/retorno` SHALL return the subset of clients where
`dias_desde_ultima_visita > 90` OR `ultima_visita` is null (never returned), sorted by
`dias_desde_ultima_visita` descending (longest overdue first, nulls last).

**FR-04** — `GET /api/clientes/{id}` SHALL return the full client profile + a list of their
vehicles, each with `total_os` and `ultima_visita`.

**FR-05** — `PUT /api/clientes/{id}` SHALL update `nome` and `email`.
Returns 404 if the client does not belong to the current oficina.
Validates `nome` min length 2, max 120.

**FR-06** — `POST /api/veiculos` SHALL create a new vehicle linked to an existing client.
Returns 409 if the plate already exists for the oficina. Normalises placa (uppercase, strip hyphens).

**FR-07** — `CriarOSRequest` SHALL accept an optional `nome_cliente: str | None` field.
When provided and the client is being created for the first time, `nome_cliente` is used
as `ClienteTable.nome` instead of the phone number.
When the client already exists, `nome_cliente` is ignored (no silent overwrite).

**FR-08** — `OSService.criar_os` SHALL use `nome_cliente` (if provided and non-empty) when
calling `ClienteRepository.create`; otherwise falls back to `telefone_cliente`.

### Non-functional

**NFR-01** — All read endpoints respond in < 2s for a shop with up to 500 clients and 2000 OS.

**NFR-02** — All routes require `get_current_oficina` auth; queries are scoped to `oficina_id`
(no cross-tenant data leakage).

**NFR-03** — Placa normalisation (uppercase, strip `-` and spaces) is applied in the route
before any DB query — identical to `VeiculoRepository.create` behaviour.

**NFR-04** — `dias_desde_ultima_visita` is computed from `datetime.now(UTC).date()` minus
`ultima_visita.date()`. Uses only OS with `status = concluida`.

---

## Data models

### Request models (new / updated)

```python
# src/mecaniko/os/models.py — update CriarOSRequest
class CriarOSRequest(BaseModel):
    telefone_cliente: str
    nome_cliente: str | None = None          # NEW — optional real name
    placa: str
    marca: str
    modelo: str
    ano: int

# src/mecaniko/clientes/models.py — new
class AtualizarClienteRequest(BaseModel):
    nome: str = Field(..., min_length=2, max_length=120)
    email: str | None = None

class CriarVeiculoRequest(BaseModel):
    placa: str
    marca: str = Field(..., min_length=1, max_length=50)
    modelo: str = Field(..., min_length=1, max_length=80)
    ano: int = Field(..., ge=1950, le=2030)
    cor: str | None = None
    cliente_id: UUID
```

### Response models (new)

```python
# src/mecaniko/clientes/models.py — new

class OSResumo(BaseModel):
    id: UUID
    numero: str
    status: str
    tipo_servico: str | None
    descricao_estruturada: str | None
    total: Decimal
    criado_em: datetime
    aprovado_em: datetime | None

class VeiculoHistoricoResponse(BaseModel):
    id: UUID
    placa: str
    marca: str
    modelo: str
    ano: int
    cor: str | None
    cliente_id: UUID
    cliente_nome: str
    cliente_telefone: str
    total_visitas: int
    ultima_visita: datetime | None    # latest concluida OS
    historico: list[OSResumo]         # all OS, newest first

class VeiculoResumo(BaseModel):
    id: UUID
    placa: str
    marca: str
    modelo: str
    ano: int
    total_os: int
    ultima_visita: datetime | None

class ClienteListItem(BaseModel):
    id: UUID
    nome: str
    telefone: str
    email: str | None
    total_veiculos: int
    total_os: int
    ultima_visita: datetime | None
    dias_desde_ultima_visita: int | None

class ClienteDetalheResponse(BaseModel):
    id: UUID
    nome: str
    telefone: str
    email: str | None
    dias_desde_ultima_visita: int | None
    veiculos: list[VeiculoResumo]
```

---

## API contracts

### GET /api/veiculos/{placa}
- Auth: `get_current_oficina`
- Path param: `placa` — normalised before lookup
- Response 200: `VeiculoHistoricoResponse`
- Response 404: `{"detail": "Veículo não encontrado"}`

### GET /api/clientes
- Auth: `get_current_oficina`
- Response 200: `list[ClienteListItem]` sorted by `nome`

### GET /api/clientes/retorno
- Auth: `get_current_oficina`
- Response 200: `list[ClienteListItem]` where `dias_desde_ultima_visita > 90` or null,
  sorted by `dias_desde_ultima_visita` desc (nulls last)

### GET /api/clientes/{id}
- Auth: `get_current_oficina`
- Response 200: `ClienteDetalheResponse`
- Response 404: `{"detail": "Cliente não encontrado"}`

### PUT /api/clientes/{id}
- Auth: `get_current_oficina`
- Body: `AtualizarClienteRequest`
- Response 200: `ClienteDetalheResponse` (updated)
- Response 404: `{"detail": "Cliente não encontrado"}`
- Response 422: validation error (nome too short/long)

### POST /api/veiculos
- Auth: `get_current_oficina`
- Body: `CriarVeiculoRequest`
- Response 201: `VeiculoResumo`
- Response 404: `{"detail": "Cliente não encontrado"}` (if cliente_id not in oficina)
- Response 409: `{"detail": "Placa já cadastrada nesta oficina"}`

---

## Acceptance criteria

**FR-01:** Given a vehicle with plate `ABC-1234` and 3 OS (2 concluida, 1 rascunho), when `GET /api/veiculos/ABC1234`, then response contains `historico` with 3 items, `total_visitas=3`, `ultima_visita` = date of latest concluida OS.

**FR-02:** Given a client with last concluida OS 45 days ago, when `GET /api/clientes`, then the client's item has `dias_desde_ultima_visita = 45`.

**FR-03:** Given clients with 45d, 95d, and null `dias_desde_ultima_visita`, when `GET /api/clientes/retorno`, then only the 95d and null clients appear (sorted 95d first, null last).

**FR-04:** Given client with 2 vehicles (3 and 1 OS respectively), when `GET /api/clientes/{id}`, then `veiculos` has 2 items with `total_os` 3 and 1.

**FR-05:** Given `PUT /api/clientes/{id}` with `{"nome": "João Silva", "email": "j@j.com"}`, then the response has `nome="João Silva"` and DB row is updated.

**FR-06:** Given a duplicate plate POST, then response is 409 with `"Placa já cadastrada"`.

**FR-07:** Given `POST /api/os` with `nome_cliente="Maria Santos"` and a new phone number, then `ClienteTable.nome = "Maria Santos"` (not the phone number).

**FR-08:** Given `POST /api/os` with no `nome_cliente` and a new phone number, then `ClienteTable.nome = telefone_cliente` (existing fallback behaviour preserved).

---

## Files to create / modify

| File | Action |
|------|--------|
| `src/mecaniko/clientes/models.py` | Add `AtualizarClienteRequest`, `CriarVeiculoRequest`, `OSResumo`, `VeiculoHistoricoResponse`, `VeiculoResumo`, `ClienteListItem`, `ClienteDetalheResponse` |
| `src/mecaniko/clientes/repository.py` | Add `ClienteRepository.list_by_oficina`, `update`, `get_with_history`; add `VeiculoRepository.find_by_placa_with_history`, `create_for_oficina` (409 guard) |
| `src/mecaniko/clientes/routes.py` | NEW — all 6 routes |
| `src/mecaniko/os/models.py` | Add `nome_cliente: str \| None = None` to `CriarOSRequest` |
| `src/mecaniko/os/service.py` | Use `nome_cliente` in `criar_os` |
| `src/mecaniko/os/routes.py` | Pass `nome_cliente` from request body to service |
| `src/mecaniko/api/main.py` | `include_router(clientes_router)` |
| `tests/clientes/test_routes.py` | NEW — route tests |
| `tests/clientes/test_repository.py` | Extend with new query method tests |
