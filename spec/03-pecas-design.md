# Phase 3 — Design: Parts Quotation (Module 3)

> Author: Nelson Dell · May 2026

---

## Component diagram

```
┌──────────────────────────────────────────────────────────┐
│  os/routes.py (existing router, prefix="/api")           │
│                                                          │
│  POST /os/{os_id}/itens        ──► _get_editable_os()    │
│  PUT  /os/{os_id}/itens/{id}   ──► OSRepository          │
│  DELETE /os/{os_id}/itens/{id} ──► .update_item()        │
│                                    .delete_item()        │
│                                    .recalculate_totals() │
│                                                          │
│  _get_editable_os(os_id, oficina_id, session)            │
│    → get OS, check oficina scope → 404                   │
│    → check status in EDITABLE_STATUSES → 409             │
│    → returns OSTable                                     │
│                                                          │
│  EDITABLE_STATUSES = {RASCUNHO, APROVADA, EM_ANDAMENTO}  │
└──────────────────────────────────────────────────────────┘
```

---

## Data flow

### POST /api/os/{os_id}/itens
```
AdicionarItemRequest (body)
  → _get_editable_os(os_id, oficina_id, session)   [404/409 guard]
  → valor_total = quantidade × valor_unitario       [server-computed]
  → OSRepository.add_item(session, os_id, {...})    [existing method]
  → OSRepository.recalculate_totals(session, os_id) [new]
  → return ItemOS (201)
```

### PUT /api/os/{os_id}/itens/{item_id}
```
AtualizarItemRequest (body)
  → _get_editable_os(os_id, oficina_id, session)
  → valor_total = quantidade × valor_unitario
  → OSRepository.update_item(session, item_id, os_id, ...)
      → fetch ItemOSTable, verify item.os_id == os_id → None if mismatch
  → if None → 404
  → OSRepository.recalculate_totals(session, os_id)
  → return ItemOS (200)
```

### DELETE /api/os/{os_id}/itens/{item_id}
```
  → _get_editable_os(os_id, oficina_id, session)
  → OSRepository.delete_item(session, item_id, os_id)
      → fetch item, verify item.os_id == os_id → False if not found
  → if False → 404
  → OSRepository.recalculate_totals(session, os_id)
  → return 204
```

### recalculate_totals
```
  → SELECT itens WHERE os_id = X
  → mao_obra = sum(valor_total where tipo="mao_obra")
  → pecas    = sum(valor_total where tipo="peca")
  → total    = mao_obra + pecas
  → update_totals(session, os_id, mao_obra=, pecas=, total=)
```

---

## File manifest

### New files

| File | Responsibility |
|------|----------------|
| `tests/os/test_itens_routes.py` | Route tests: POST/PUT/DELETE happy paths, 404/409 edge cases |
| `tests/os/test_itens_repository.py` | Repo tests: `update_item`, `delete_item`, `recalculate_totals` |

### Modified files

| File | Change |
|------|--------|
| `src/mecaniko/os/models.py` | Add `AdicionarItemRequest` |
| `src/mecaniko/os/repository.py` | Add `update_item`, `delete_item`, `recalculate_totals` |
| `src/mecaniko/os/routes.py` | Add `_get_editable_os` + 3 item mutation routes |

---

## Key interfaces

### `os/models.py`

```python
class AdicionarItemRequest(BaseModel):
    descricao: str = Field(..., min_length=3, max_length=200)
    tipo: Literal["mao_obra", "peca"]
    quantidade: Decimal = Field(..., gt=0, decimal_places=2)
    valor_unitario: Decimal = Field(..., ge=0, decimal_places=2)

AtualizarItemRequest = AdicionarItemRequest
```

### `os/repository.py`

```python
async def update_item(
    self, session: AsyncSession, item_id: UUID, os_id: UUID,
    *, descricao: str, tipo: str, quantidade: Decimal,
    valor_unitario: Decimal, valor_total: Decimal
) -> ItemOSTable | None: ...  # None if item.os_id != os_id

async def delete_item(
    self, session: AsyncSession, item_id: UUID, os_id: UUID
) -> bool: ...  # False if not found or os_id mismatch

async def recalculate_totals(
    self, session: AsyncSession, os_id: UUID
) -> OSTable: ...
```

### `os/routes.py`

```python
EDITABLE_STATUSES = {OSStatus.RASCUNHO, OSStatus.APROVADA, OSStatus.EM_ANDAMENTO}

async def _get_editable_os(os_id, oficina_id, session) -> OSTable:
    # 404 if not found / wrong oficina
    # 409 if status not in EDITABLE_STATUSES

@router.post("/os/{os_id}/itens", status_code=201)
@router.put("/os/{os_id}/itens/{item_id}")
@router.delete("/os/{os_id}/itens/{item_id}", status_code=204)
```

---

## Dependencies

No new packages.

## Migration

No new tables needed.
