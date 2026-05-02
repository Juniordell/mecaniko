# Phase 3 — Design: Pix + NFS-e (Module 4)

> Author: Nelson Dell · May 2026

---

## Component diagram

```
┌─────────────────────────────────────────────────────────────┐
│  os/routes.py                                               │
│                                                             │
│  GET /os/{id}/pix ──► pix.build_pix_payload()              │
│                        pix.build_pix_qr()                  │
│                   ──► return PixResponse                    │
│                                                             │
│  POST /os/{id}/pagar (modified) ──► OSService.pagar()      │
│    └── set_status("pago")                                   │
│    └── whatsapp.send_template(TEMPLATE_PAGO)   [existing]   │
│    └── nfse_client.emitir()                    [NEW]        │
│    └── os_repo.store_nfse()                    [NEW]        │
│    └── return {status, os_id, nfse_numero}                  │
└─────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────┐
│  src/mecaniko/pix.py                                        │
│  build_pix_payload(pix_key, valor, nome, cidade, ref) → str │
│  build_pix_qr(payload) → str (base64 PNG)                   │
│                                                             │
│  src/mecaniko/nfse.py                                       │
│  NFSeResult(dataclass)                                      │
│  LoggingNFSeClient.emitir(...) → NFSeResult                 │
│  make_nfse_client(settings) → LoggingNFSeClient             │
└─────────────────────────────────────────────────────────────┘
```

---

## Data flow

### GET /api/os/{os_id}/pix
```
Route handler
  → repo.find_by_id(session, os_id)          [404 if missing/wrong oficina]
  → if row.status != "concluida" → 422
  → pix_key = oficina.pix_key or settings.pix_key or "mecaniko@pix"
  → payload = pix.build_pix_payload(
        pix_key=pix_key, valor=row.total,
        nome_beneficiario=oficina.nome,
        cidade="Brasil", referencia=row.numero)
  → qr_b64 = pix.build_pix_qr(payload)
  → return PixResponse(pix_copia_cola=payload,
                        qr_image_base64=qr_b64,
                        valor=row.total, os_numero=row.numero)
```

### POST /api/os/{os_id}/pagar (extended)
```
svc.pagar(session, os_id=os_id, cliente_telefone=...,
          oficina_cnpj=oficina.cnpj, oficina_nome=oficina.nome)
  → check status == "concluida"
  → os_repo.set_status(session, os_id, "pago")
  → whatsapp.send_template(TEMPLATE_PAGO, ...)
  → try:
      result = nfse_client.emitir(
          os_numero=row.numero, cnpj_prestador=oficina_cnpj,
          valor=row.total, descricao=row.descricao_estruturada or row.numero,
          tomador_nome="", tomador_doc=None)
      await os_repo.store_nfse(session, os_id,
          numero=result.numero_protocolo,
          pdf_url=result.pdf_url,
          emitida_em=result.emitida_em)
    except Exception:
      logger.exception("NFS-e emission failed for OS %s", os_id)
```

---

## File manifest

### New files

| File | Responsibility |
|------|----------------|
| `src/mecaniko/pix.py` | `build_pix_payload` (EMV BR Code + CRC-16), `build_pix_qr` (base64 PNG via qrcode) |
| `src/mecaniko/nfse.py` | `NFSeResult` dataclass, `LoggingNFSeClient`, `make_nfse_client` factory |
| `migrations/versions/003_add_nfse_columns.py` | Adds `nfse_numero`, `nfse_pdf_url`, `nfse_emitida_em` to `ordens_servico` |
| `tests/test_pix.py` | Unit tests for EMV payload structure, CRC-16, base64 QR output |
| `tests/test_nfse.py` | Unit tests for `LoggingNFSeClient.emitir` and `make_nfse_client` |
| `tests/os/test_pix_routes.py` | Route tests: GET /os/{id}/pix (200, 404, 422) |
| `tests/os/test_pagar_nfse.py` | Service/route tests: pagar stores NFS-e; pagar succeeds when emitir raises |

### Modified files

| File | Change |
|------|--------|
| `pyproject.toml` | Add `qrcode>=7.4,<8.0` |
| `src/mecaniko/config.py` | Add `pix_key`, `cnpj`, `nfse_provider` fields |
| `src/mecaniko/auth.py` | Add `pix_key`, `cnpj` to `Oficina`; populate from `get_settings()` |
| `src/mecaniko/os/db.py` | Add `nfse_numero`, `nfse_pdf_url`, `nfse_emitida_em` to `OSTable` |
| `src/mecaniko/os/models.py` | Add `PixResponse` |
| `src/mecaniko/os/repository.py` | Add `store_nfse(session, os_id, *, numero, pdf_url, emitida_em)` |
| `src/mecaniko/os/service.py` | Add `nfse_client=None` to constructor; extend `pagar` with NFS-e call |
| `src/mecaniko/os/routes.py` | Add `GET /os/{id}/pix`; wire `nfse_client` into `_service()` |

---

## Key interfaces

### `pix.py`
```python
def build_pix_payload(
    *, pix_key: str, valor: Decimal,
    nome_beneficiario: str, cidade: str, referencia: str
) -> str: ...
# EMV string: "000201..." ending with "6304XXXX"

def build_pix_qr(payload: str) -> str: ...
# base64-encoded PNG (no data: prefix)
```

### `nfse.py`
```python
@dataclass
class NFSeResult:
    numero_protocolo: str
    pdf_url: str | None
    emitida_em: datetime

class LoggingNFSeClient:
    def emitir(self, *, os_numero: str, cnpj_prestador: str | None,
               valor: Decimal, descricao: str,
               tomador_nome: str, tomador_doc: str | None = None) -> NFSeResult: ...

def make_nfse_client(settings) -> LoggingNFSeClient: ...
```

### Migration 003
```python
op.add_column("ordens_servico", sa.Column("nfse_numero", sa.String(50), nullable=True))
op.add_column("ordens_servico", sa.Column("nfse_pdf_url", sa.String(500), nullable=True))
op.add_column("ordens_servico", sa.Column("nfse_emitida_em", sa.DateTime(timezone=True), nullable=True))
```

---

## Dependencies

- `qrcode>=7.4,<8.0` — QR PNG from Pix EMV payload

## Setup steps

1. `uv add qrcode` — already done
2. `uv run alembic upgrade head` — applies migration 003
3. Set `PIX_KEY=your-pix-key` in `.env`
