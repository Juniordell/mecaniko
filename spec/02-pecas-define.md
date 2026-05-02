# Phase 2 — Define: Parts Quotation (Module 3)

> Author: Nelson Dell · May 2026

---

## Clarity Score: 15/15

| Dimension | Score | Notes |
|-----------|-------|-------|
| Problem clarity | 3/3 | Gap is clear: routes + typed models + auto-totals |
| User clarity | 3/3 | Mechanic during active repair |
| Scope clarity | 3/3 | Manual CRUD only, no supplier API, no inventory |
| Data clarity | 3/3 | All fields, constraints, computed values defined |
| Success clarity | 3/3 | Every FR has a measurable AC |

---

## Requirements

### Functional

**FR-01** — `POST /api/os/{os_id}/itens` SHALL add a line item to an OS.
`valor_total` is computed server-side as `quantidade × valor_unitario` (never accepted from client).
Returns 201 with the created `ItemOS`.
Returns 404 if the OS does not belong to the current `oficina_id`.
Returns 409 if the OS `status` is not in `{rascunho, aprovada, em_andamento}`.

**FR-02** — `PUT /api/os/{os_id}/itens/{item_id}` SHALL update all fields of an existing item.
Recomputes `valor_total = quantidade × valor_unitario`.
Returns 200 with the updated `ItemOS`.
Returns 404 if the item does not exist on that OS for that oficina.
Returns 409 if the OS status is locked.

**FR-03** — `DELETE /api/os/{os_id}/itens/{item_id}` SHALL remove a line item from an OS.
Returns 204 on success.
Returns 404 if the item does not exist on that OS for that oficina.
Returns 409 if OS status is locked.

**FR-04** — After every mutation (add, update, delete), the OS totals SHALL be recalculated:
```
total_mao_obra = sum(valor_total for itens where tipo == "mao_obra")
total_pecas    = sum(valor_total for itens where tipo == "peca")
total          = total_mao_obra + total_pecas
```

**FR-05** — `OSRepository` SHALL gain three new methods:
- `update_item(session, item_id, os_id, ...)` — updates fields, returns `ItemOSTable | None`
- `delete_item(session, item_id, os_id)` — deletes row, returns `bool`
- `recalculate_totals(session, os_id)` — loads all items, calls `update_totals`

### Non-functional

**NFR-01** — All item mutation endpoints respond in < 500ms.

**NFR-02** — All routes require `get_current_oficina`; queries are scoped via OS `oficina_id`.

**NFR-03** — `valor_total` is always computed server-side; the field is absent from all request models.

---

## Data models

### Request models (new)

```python
# src/mecaniko/os/models.py — add

class AdicionarItemRequest(BaseModel):
    descricao: str = Field(..., min_length=3, max_length=200)
    tipo: Literal["mao_obra", "peca"]
    quantidade: Decimal = Field(..., gt=0, decimal_places=2)
    valor_unitario: Decimal = Field(..., ge=0, decimal_places=2)

AtualizarItemRequest = AdicionarItemRequest  # same shape, PUT semantics
```

### Response models

`ItemOS` (already exists in `os/models.py`) — used as-is.

---

## API contracts

### POST /api/os/{os_id}/itens
- Auth: `get_current_oficina`
- Body: `AdicionarItemRequest`
- Response 201: `ItemOS`
- Response 404: `{"detail": "OS não encontrada"}`
- Response 409: `{"detail": "OS não pode ser editada neste status"}`

### PUT /api/os/{os_id}/itens/{item_id}
- Auth: `get_current_oficina`
- Body: `AtualizarItemRequest`
- Response 200: `ItemOS`
- Response 404: `{"detail": "Item não encontrado"}`
- Response 409: `{"detail": "OS não pode ser editada neste status"}`

### DELETE /api/os/{os_id}/itens/{item_id}
- Auth: `get_current_oficina`
- Response 204
- Response 404: `{"detail": "Item não encontrado"}`
- Response 409: `{"detail": "OS não pode ser editada neste status"}`

---

## Acceptance criteria

**FR-01:** Given OS in `rascunho`, when `POST /api/os/{id}/itens` with `{tipo:"peca", descricao:"Filtro de óleo", quantidade:2, valor_unitario:45.00}`, then 201 with `valor_total=90.00` and OS `total_pecas=90.00`.

**FR-02:** Given item with `valor_unitario=45.00, quantidade=2`, when `PUT` with `{valor_unitario:50.00, quantidade:3}`, then `valor_total=150.00` and OS totals updated.

**FR-03:** Given OS with one peca item (`valor_total=90.00`), when `DELETE`, then 204 and `total_pecas=0.00`.

**FR-04:** Given OS with `status=pago`, when any item mutation attempted, then 409.

**FR-05:** Given OS not belonging to current oficina, when any item mutation attempted, then 404.

---

## Files to create / modify

| File | Action |
|------|--------|
| `src/mecaniko/os/models.py` | Add `AdicionarItemRequest` |
| `src/mecaniko/os/repository.py` | Add `update_item`, `delete_item`, `recalculate_totals` |
| `src/mecaniko/os/routes.py` | Add `_get_editable_os` helper + 3 item mutation routes |
| `tests/os/test_itens_routes.py` | NEW — route tests |
| `tests/os/test_itens_repository.py` | NEW — repository tests |
