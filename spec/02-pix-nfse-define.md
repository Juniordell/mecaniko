# Phase 2 — Define: Pix + NFS-e (Module 4)

> Author: Nelson Dell · May 2026

---

## Clarity Score: 15/15

| Dimension | Score | Notes |
|-----------|-------|-------|
| Problem clarity | 3/3 | Clear gap, two concrete flows |
| User clarity | 3/3 | Mechanic flow fully defined |
| Scope clarity | 3/3 | No gateway, no webhook, stub only |
| Data clarity | 3/3 | All shapes, DB columns, computed fields |
| Success clarity | 3/3 | Every FR measurable |

---

## Requirements

### Functional

**FR-01** — `GET /api/os/{os_id}/pix` SHALL return a Pix payment payload for the OS total.
Returns 200 with `PixResponse` when OS `status == concluida`.
Returns 404 if OS not found for oficina.
Returns 422 if OS is not in `concluida`.
The Pix EMV payload is built from `oficina.pix_key`, `os.total`, `os.numero`, `oficina.nome`.

**FR-02** — The Pix EMV payload SHALL follow the Banco Central BR Code spec:
- GUI `br.gov.bcb.pix`, Pix key from `Settings.pix_key`
- Amount = `os.total` formatted as `"125.00"`
- Reference label = `os.numero`
- CRC-16 appended per EMV spec
- `qrcode` library generates a PNG → returned as base64 string

**FR-03** — `OSService.pagar` SHALL call `nfse_client.emitir()` after setting status to `pago`.
`NFSeClient.emitir()` returns an `NFSeResult`.
The result is persisted via `OSRepository.store_nfse()`.

**FR-04** — `OSRepository.store_nfse` SHALL write `nfse_numero`, `nfse_pdf_url`, `nfse_emitida_em` to the OS row.

**FR-05** — `LoggingNFSeClient.emitir()` SHALL log the emission and return a deterministic fake `NFSeResult`
(protocol = `"NFSE-{os_numero}"`, pdf_url = `None`, emitida_em = now).

**FR-06** — `make_nfse_client(settings)` SHALL return `LoggingNFSeClient` when `settings.nfse_provider` is `None`.

**FR-07** — `Settings` SHALL gain `pix_key: str | None = None`, `cnpj: str | None = None`, `nfse_provider: str | None = None`.

**FR-08** — `Oficina` SHALL gain `pix_key: str | None = None` and `cnpj: str | None = None`, populated from `get_settings()`.

### Non-functional

**NFR-01** — `GET /api/os/{id}/pix` responds in < 500ms.

**NFR-02** — NFS-e emission failure SHALL NOT block `pagar` — exceptions are caught, logged, flow continues.

**NFR-03** — `pix_key` and `cnpj` are never logged or returned in error responses.

**NFR-04** — All routes require `get_current_oficina` auth.

---

## Data models

### New in `os/models.py`

```python
class PixResponse(BaseModel):
    pix_copia_cola: str
    qr_image_base64: str
    valor: Decimal
    os_numero: str
```

### New `src/mecaniko/nfse.py`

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

### New `src/mecaniko/pix.py`

```python
def build_pix_payload(*, pix_key: str, valor: Decimal,
    nome_beneficiario: str, cidade: str, referencia: str) -> str: ...

def build_pix_qr(payload: str) -> str: ...  # base64 PNG
```

### OSTable additions (migration 003)

```python
nfse_numero: Mapped[str | None]
nfse_pdf_url: Mapped[str | None]
nfse_emitida_em: Mapped[datetime | None]
```

---

## API contracts

### GET /api/os/{os_id}/pix
- Auth: `get_current_oficina`
- Response 200: `PixResponse`
- Response 404: `{"detail": "OS não encontrada"}`
- Response 422: `{"detail": "OS deve estar em concluida para gerar Pix"}`

### POST /api/os/{os_id}/pagar (modified)
- Auth: `get_current_oficina`
- Response 200: `{"status": "pago", "os_id": "...", "nfse_numero": "..."}`
- Response 404: `{"detail": "OS não encontrada"}`
- Response 422: `{"detail": "OS deve estar em concluida para pagar"}`

---

## Acceptance criteria

**FR-01:** Given OS in `concluida` with `total=125.50`, when `GET /api/os/{id}/pix`, then 200 with `valor="125.50"`, `pix_copia_cola` contains the pix_key, `qr_image_base64` is non-empty.

**FR-02:** Given `build_pix_payload(pix_key="11999999999", valor=Decimal("50.00"), ...)`, then string starts with `"000201"` and ends with 4-char CRC-16 hex.

**FR-03:** Given OS in `concluida`, when `POST /api/os/{id}/pagar`, then response includes `nfse_numero` and OS row has `nfse_emitida_em` set.

**FR-04:** Given `LoggingNFSeClient`, when `emitir(os_numero="OS-0001", ...)`, then returns `NFSeResult` with `numero_protocolo="NFSE-OS-0001"`.

**FR-05:** Given `nfse_client.emitir()` raises, when `pagar` is called, then OS status still becomes `pago` and no 500 is returned.

**FR-06:** Given `Settings(nfse_provider=None)`, when `make_nfse_client(settings)`, then returns `LoggingNFSeClient`.

**FR-07:** Given OS in `rascunho`, when `GET /api/os/{id}/pix`, then 422.
