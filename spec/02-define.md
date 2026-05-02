# Phase 2 — Define: OS Digital
> Module: Digital Service Order — first MVP feature
> Author: Nelson Dell · April 2026

## Clarity Score: 15/15 ✓

| Dimension | Score | Notes |
|-----------|-------|-------|
| Problem clarity | 3/3 | Flow documented end-to-end in strategic doc; bottleneck is clear |
| User clarity | 3/3 | Two actors: mechanic (creates) + client (approves). Roles do not overlap |
| Scope clarity | 3/3 | Hard boundary: OS creation → client approval. Pix/invoice is Module 4 |
| Data clarity | 3/3 | All inputs, states, outputs, and field types defined below |
| Success clarity | 3/3 | Single measurable gate: OS created + approved < 30 min |

---

## Functional Requirements

### OS Creation (mechanic)

- **FR-01** — The system shall allow an authenticated mechanic to create a new OS by providing: client phone number, vehicle plate, and at least one photo of the problem area.
- **FR-02** — The system shall accept up to 10 photos per OS (JPEG or PNG, max 10 MB each). Photos shall be stored with the OS and returned in all OS detail responses.
- **FR-03** — The system shall accept a voice note (MP3/M4A/OGG, up to 2 minutes / 25 MB) attached to an OS in the `rascunho` state.
- **FR-04** — When a voice note is attached, the system shall automatically transcribe it using Whisper (OpenAI API) and store the transcript in `descricao_transcrita`. Transcription shall complete within 30 seconds.
- **FR-05** — After transcription, the system shall call Claude Sonnet 4.6 to: (a) classify the repair type from `TipoServico`, (b) generate a professional `descricao_estruturada` in pt-BR (3–5 sentences, no jargon, suitable for showing to the end client). This call shall complete within 30 seconds.
- **FR-06** — The system shall allow the mechanic to add/edit/remove `ItemOS` entries (labor and parts) with description, quantity, and unit price. The system shall auto-compute `valor_total` per item and `total_mao_obra`, `total_pecas`, `total` on the OS.
- **FR-07** — When the mechanic triggers "Enviar para Aprovação", the system shall: (a) move OS status to `aguardando_aprovacao`, (b) generate a unique `token_aprovacao` (UUID4), (c) fire a WhatsApp template message to the client with the approval link.

### Client Approval (public, no login)

- **FR-08** — The system shall expose a public URL `/aprovacao/{token}` that renders: vehicle info, structured description, itemised quote (each line with description, qty, unit price, total), shop name/phone, and action buttons (Aprovar Tudo / Aprovar Itens / Recusar).
- **FR-09** — The client shall be able to approve all items at once or toggle approval per item. The total of approved items shall update live on the page.
- **FR-10** — On final submission, the client shall provide a digital consent by typing their full name (used as legal consent record, stored as `assinatura_digital`). The system shall record `aprovado_em` timestamp and IP address.
- **FR-11** — On approval submission, the system shall move OS status to `aprovada` and send a WhatsApp notification to the shop (using an internal template).
- **FR-12** — If the token has expired (> 7 days) or the OS status is not `aguardando_aprovacao`, the approval page shall render a clear error message in pt-BR with the shop's phone number.

### OS Management (shop staff)

- **FR-13** — Authenticated shop staff shall be able to list all OS for their shop, filtered by status. Default view: active OS (not `concluida` or `cancelada`), sorted by `criado_em` descending.
- **FR-14** — The system shall allow manually advancing OS status through the lifecycle: `rascunho` → `aguardando_aprovacao` → `aprovada` → `em_andamento` → `concluida`. Cancellation is allowed from any non-final state.

---

## Non-Functional Requirements

- **NFR-01** — All API responses (except AI generation endpoints) shall return in < 2s at p95 under normal load (≤ 30 concurrent users in pilot).
- **NFR-02** — AI generation (transcription + Claude description) shall complete in < 30s p95. A loading state is shown to the mechanic during this window.
- **NFR-03** — The `/aprovacao/{token}` page shall achieve Lighthouse performance score ≥ 80 on mobile (390px, simulated 4G). Initial render < 3s.
- **NFR-04** — All text in pt-BR. Currency formatted as `R$ X.XXX,XX`. Dates as `DD/MM/AAAA`.
- **NFR-05** — Zero PII (name, phone, plate) written to application logs. Log only OS IDs, status transitions, and latency.
- **NFR-06** — `token_aprovacao` is a random UUID4, never sequential. Approval tokens expire after 7 days.
- **NFR-07** — Test coverage ≥ 80% for all new modules (`src/mecaniko/os/`).
- **NFR-08** — No authentication required for the client approval page (`/aprovacao/{token}`). The token is the only secret.

---

## Data Models

```python
from uuid import UUID, uuid4
from decimal import Decimal
from datetime import datetime
from enum import Enum
from typing import Literal
from pydantic import BaseModel, Field, field_validator
import re


class OSStatus(str, Enum):
    RASCUNHO            = "rascunho"
    AGUARDANDO_APROVACAO = "aguardando_aprovacao"
    APROVADA            = "aprovada"
    EM_ANDAMENTO        = "em_andamento"
    CONCLUIDA           = "concluida"
    CANCELADA           = "cancelada"


class TipoServico(str, Enum):
    MOTOR       = "motor"
    FREIOS      = "freios"
    SUSPENSAO   = "suspensao"
    ELETRICA    = "eletrica"
    FUNILARIA   = "funilaria"
    PREVENTIVA  = "preventiva"
    OUTROS      = "outros"


class ItemOS(BaseModel):
    id: UUID = Field(default_factory=uuid4)
    descricao: str = Field(..., min_length=3, max_length=200)
    tipo: Literal["mao_obra", "peca"]
    quantidade: Decimal = Field(..., gt=0, decimal_places=2)
    valor_unitario: Decimal = Field(..., ge=0, decimal_places=2)
    valor_total: Decimal = Field(..., ge=0, decimal_places=2)
    aprovado: bool | None = None  # None = not yet reviewed by client


class OrdemServico(BaseModel):
    id: UUID = Field(default_factory=uuid4)
    numero: str                     # "OS-2026-001" — generated by server
    status: OSStatus = OSStatus.RASCUNHO
    criado_em: datetime
    atualizado_em: datetime

    # Relations
    oficina_id: UUID
    mecanico_id: UUID
    veiculo_id: UUID

    # Media
    fotos: list[str] = Field(default_factory=list)      # storage URLs
    voz_url: str | None = None                           # storage URL

    # AI outputs
    descricao_transcrita: str | None = None              # Whisper transcript
    tipo_servico: TipoServico | None = None              # Claude classification
    descricao_estruturada: str | None = None             # Claude prose (pt-BR)

    # Quote
    itens: list[ItemOS] = Field(default_factory=list)
    total_mao_obra: Decimal = Decimal("0.00")
    total_pecas: Decimal = Decimal("0.00")
    total: Decimal = Decimal("0.00")

    # Approval
    token_aprovacao: UUID | None = None
    token_expira_em: datetime | None = None
    aprovado_em: datetime | None = None
    assinatura_digital: str | None = None    # client's typed full name
    ip_aprovacao: str | None = None


class Veiculo(BaseModel):
    id: UUID = Field(default_factory=uuid4)
    placa: str          # "ABC-1234" (old) or "ABC1D23" (Mercosul)
    marca: str = Field(..., min_length=1, max_length=50)
    modelo: str = Field(..., min_length=1, max_length=80)
    ano: int = Field(..., ge=1950, le=2030)
    cor: str | None = None
    cliente_id: UUID
    oficina_id: UUID

    @field_validator("placa")
    @classmethod
    def validar_placa(cls, v: str) -> str:
        v = v.upper().replace("-", "").replace(" ", "")
        if not re.match(r"^[A-Z]{3}\d{4}$|^[A-Z]{3}\d[A-Z]\d{2}$", v):
            raise ValueError("Placa inválida. Use ABC-1234 ou ABC1D23.")
        return v


class Cliente(BaseModel):
    id: UUID = Field(default_factory=uuid4)
    nome: str = Field(..., min_length=2, max_length=120)
    telefone: str           # E.164: +5511999999999
    email: str | None = None
    oficina_id: UUID

    @field_validator("telefone")
    @classmethod
    def validar_telefone(cls, v: str) -> str:
        if not re.match(r"^\+55\d{10,11}$", v):
            raise ValueError("Telefone deve estar no formato E.164: +5511999999999")
        return v
```

---

## API Contracts

### Create OS
```
POST /api/os
Auth: Bearer token (mechanic or owner)
Request:
  {
    "telefone_cliente": "+5551999990001",
    "placa": "ABC-1234",
    "marca": "Honda",
    "modelo": "Civic",
    "ano": 2014
  }
Response 201:
  { "id": "<uuid>", "numero": "OS-2026-001", "status": "rascunho" }
Errors:
  400 — placa inválida | telefone inválido
  409 — placa already has open OS in this shop
```

### Upload Photo
```
POST /api/os/{id}/fotos
Auth: Bearer token
Content-Type: multipart/form-data
Body: file (JPEG|PNG, max 10 MB)
Response 200:
  { "foto_url": "https://storage.../os/{id}/foto-{n}.jpg", "total_fotos": 3 }
Errors:
  400 — tipo de arquivo inválido | arquivo muito grande
  409 — OS não está em estado rascunho
  413 — limite de 10 fotos atingido
```

### Attach Voice + Trigger AI
```
POST /api/os/{id}/voz
Auth: Bearer token
Content-Type: multipart/form-data
Body: file (MP3|M4A|OGG, max 25 MB / 2 min)
Response 202:
  { "job_id": "<uuid>", "status": "processando" }
# Client polls GET /api/os/{id} until descricao_estruturada is set
Errors:
  400 — formato inválido | arquivo muito grande
  409 — OS não está em estado rascunho
```

### Send for Client Approval
```
POST /api/os/{id}/enviar-aprovacao
Auth: Bearer token
Request: {} (empty body)
Response 200:
  {
    "token_aprovacao": "<uuid>",
    "link": "https://mecaniko.com.br/aprovacao/<token>",
    "whatsapp_enviado": true,
    "expira_em": "2026-05-07T14:00:00Z"
  }
Errors:
  400 — OS sem itens | OS sem descrição estruturada
  409 — OS não está em estado rascunho
```

### Client Approval Page (public)
```
GET /api/aprovacao/{token}
Auth: none
Response 200:
  {
    "os_numero": "OS-2026-001",
    "veiculo": { "placa": "ABC-1234", "marca": "Honda", "modelo": "Civic", "ano": 2014 },
    "descricao": "...",
    "tipo_servico": "freios",
    "itens": [ { "id": "...", "descricao": "...", "tipo": "mao_obra", "valor_total": "320.00" } ],
    "total": "480.00",
    "oficina": { "nome": "Oficina Bento Gonçalves", "telefone": "+5551988880001" },
    "expira_em": "2026-05-07T14:00:00Z"
  }
Errors:
  404 — token inválido
  410 — token expirado ou OS não aguarda aprovação
```

### Submit Client Approval
```
POST /api/aprovacao/{token}
Auth: none
Request:
  {
    "itens_aprovados": ["<item-uuid>", "<item-uuid>"],
    "assinatura_digital": "Adriano Silva",
    "ip": "<client IP — injected by server>"
  }
Response 200:
  { "status": "aprovada", "total_aprovado": "480.00", "aprovado_em": "2026-04-30T14:01:00Z" }
Errors:
  400 — assinatura_digital vazia | nenhum item aprovado
  404 — token inválido
  409 — aprovação já registrada
  410 — token expirado
```

---

## Acceptance Criteria

| Req | Given | When | Then |
|-----|-------|------|------|
| FR-01 | Mechanic is authenticated | Creates OS with valid phone + plate | OS created with status `rascunho`, número assigned |
| FR-01 | Mechanic submits invalid plate (e.g. "XYZ") | Creates OS | API returns 400 with "Placa inválida" message |
| FR-02 | OS is in `rascunho` | Mechanic uploads 11th photo | API returns 413 with "limite de 10 fotos atingido" |
| FR-04 | Voice note attached | Processing completes | `descricao_transcrita` is set in pt-BR within 30s |
| FR-05 | Transcription complete | Claude call returns | `tipo_servico` and `descricao_estruturada` are set; description is 3–5 sentences in pt-BR |
| FR-06 | OS has items | Mechanic edits item quantity | `valor_total`, `total_mao_obra`, `total` recomputed correctly |
| FR-07 | OS has ≥ 1 item and `descricao_estruturada` | Mechanic clicks "Enviar para Aprovação" | Status → `aguardando_aprovacao`; WhatsApp sent; link returned with expiry |
| FR-07 | OS has no items | Mechanic clicks "Enviar para Aprovação" | API returns 400 "OS sem itens" |
| FR-08 | Valid unexpired token | Client opens `/aprovacao/{token}` | Page renders with vehicle, description, all items, and total in R$ |
| FR-08 | Expired token | Client opens link | Page shows "link expirado" and shop phone number |
| FR-09 | Client is on approval page | Toggles 2 of 3 items approved | Total updates live to reflect approved items only |
| FR-10 | Client approves with empty name field | Submits | API returns 400 "assinatura_digital obrigatória" |
| FR-10 | Client types name and submits | Submission succeeds | `assinatura_digital` stored, `aprovado_em` recorded, IP logged |
| FR-11 | Client submits approval | Submission succeeds | OS status → `aprovada`; mechanic receives WhatsApp notification |
| FR-12 | Token was already used | Client submits again | API returns 409 "aprovação já registrada" |
| FR-14 | OS is in `aprovada` | Staff advances to `em_andamento` | Status updated; `atualizado_em` refreshed |

---

## OS Lifecycle State Machine

```
rascunho
   │
   ├─── (mechanic sends) ──► aguardando_aprovacao
   │                                │
   │                    (client approves) ──► aprovada
   │                                              │
   │                                   (work begins) ──► em_andamento
   │                                                           │
   │                                                 (done) ──► concluida
   │
   └─── (any non-final state) ──► cancelada
```

---

**Gate:** Clarity Score **15/15** ✓ → proceed to `/design`
