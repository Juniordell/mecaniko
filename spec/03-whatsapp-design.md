# Phase 3 — Design: WhatsApp Automation (Module 5)

> Author: Nelson Dell · May 2026

---

## Component diagram

```
┌──────────────────────────────────────────────────────────────┐
│  FastAPI routes (os/routes.py)                               │
│  POST /iniciar  /concluir  /pagar                            │
│        │                                                     │
│        ▼                                                     │
│  OSService (os/service.py)          ◄── BackgroundTasks      │
│  criar_os / enviar_aprovacao               │                 │
│  registrar_aprovacao                       │                 │
│  iniciar / concluir / pagar                │                 │
│        │                                   │                 │
│        ├──► OSRepository ──► DB            │                 │
│        ├──► LembreteRepository ──► DB      │                 │
│        └──► WhatsAppClient ───────────────►│                 │
│                  │                                           │
│         ┌────────┴─────────┐                                 │
│  LoggingWhatsAppClient  TwilioWhatsAppClient                 │
│  (stub / tests)          httpx.Client → Twilio REST API      │
│                                                              │
│  APScheduler (scheduler.py) ── lifespan ── api/main.py       │
│  every 5 min → send_pending_lembretes                        │
│      └──► LembreteRepository.list_pending                    │
│      └──► TwilioWhatsAppClient.send_template                 │
│      └──► LembreteRepository.mark_sent                       │
└──────────────────────────────────────────────────────────────┘
```

---

## Data flow

### Status transition with template fire

```
Route handler
  → validate precondition (current status)
  → OSRepository.set_status(session, os_id, new_status)
  → build template vars  (os/templates.py)
  → BackgroundTasks.add_task(whatsapp.send_template, ...)
  → return {status: new_status}
```

### Maintenance reminder lifecycle

```
POST /concluir
  → OSRepository.set_status(... concluida)
  → LembreteRepository.create_batch(os_id, telefone, veiculo, days=[30,60,90])

APScheduler job (every 5 min)
  → LembreteRepository.list_pending(now)          # enviar_em <= now, enviado=false
  → for each: whatsapp.send_template(os_lembrete_revisao, ...)
  → LembreteRepository.mark_sent(lembrete_id)
```

### Twilio HTTP call

```
TwilioWhatsAppClient.send_template(to, template, variables)
  → POST https://api.twilio.com/2010-04-01/Accounts/{SID}/Messages.json
     Basic auth: (account_sid, auth_token)
     form: From=whatsapp:{from_number}
           To=whatsapp:{to}
           Body={template}:{json(variables)}     ← sandbox
           (prod: ContentSid + ContentVariables)
  → on non-2xx: retry 1s/2s/4s, log ERROR after 3rd failure
```

---

## File manifest

### New files

| File | Responsibility |
|------|----------------|
| `src/mecaniko/os/templates.py` | Template name constants (`TEMPLATE_*`) and `build_vars(template, os_row, **ctx) → dict` |
| `src/mecaniko/scheduler.py` | `make_scheduler(settings)` → `AsyncIOScheduler`; `send_pending_lembretes(settings)` job |
| `tests/os/test_whatsapp.py` | Unit tests for `TwilioWhatsAppClient` — mock `httpx.Client`, assert retry behaviour |
| `tests/infra/test_scheduler.py` | Unit tests for `send_pending_lembretes` — mock `LembreteRepository` + `WhatsAppClient` |

### Modified files

| File | Change |
|------|--------|
| `src/mecaniko/config.py` | Remove `whatsapp_api_key`; add `twilio_account_sid`, `twilio_auth_token`, `twilio_whatsapp_from` |
| `src/mecaniko/whatsapp.py` | Rename existing class → `LoggingWhatsAppClient`; add `TwilioWhatsAppClient` with `httpx` + retry; add `make_whatsapp_client(settings)` factory |
| `src/mecaniko/os/models.py` | Add `OSStatus.PAGO = "pago"`; add `LembreteRevisao` Pydantic model |
| `src/mecaniko/os/db.py` | Add `LembreteRevisaoTable` SQLAlchemy model |
| `src/mecaniko/os/repository.py` | Add `OSRepository.set_status`; add `LembreteRepository` (create_batch, list_pending, mark_sent) |
| `src/mecaniko/os/service.py` | Update `criar_os`, `enviar_aprovacao`, `registrar_aprovacao` to pass template vars; add `iniciar`, `concluir`, `pagar` methods |
| `src/mecaniko/os/routes.py` | Add `POST /os/{id}/iniciar`, `/concluir`, `/pagar`; wire `Oficina.nome` and `base_url` into template ctx; switch to `make_whatsapp_client(settings)` |
| `src/mecaniko/api/main.py` | Add scheduler start/stop to `lifespan` |
| `tests/os/test_service.py` | Add tests for `iniciar`, `concluir`, `pagar`, updated `enviar_aprovacao` vars |
| `tests/os/test_routes.py` | Add tests for three new routes and status preconditions |
| `migrations/versions/*.py` | New Alembic migration: `add_lembretes_revisao_table` |
| `pyproject.toml` | Add `apscheduler>=3.10,<4.0` to core dependencies |

---

## Key interfaces

### `whatsapp.py`

```python
class LoggingWhatsAppClient:           # renamed from WhatsAppClient — dev/test stub
    def send_template(self, to, template, variables=None) -> None: ...

class TwilioWhatsAppClient:            # production impl
    def __init__(self, account_sid, auth_token, from_number): ...
    def send_template(self, to, template, variables=None) -> None: ...
    # retries 3x: 1s → 2s → 4s; logs ERROR on final failure

def make_whatsapp_client(settings: Settings) -> LoggingWhatsAppClient | TwilioWhatsAppClient:
    # returns TwilioWhatsAppClient if twilio_account_sid is set, else LoggingWhatsAppClient
```

### `os/templates.py`

```python
TEMPLATE_CHEGADA       = "os_chegada_confirmada"
TEMPLATE_APROVACAO_LINK = "os_aprovacao_link"
TEMPLATE_APROVADO      = "os_aprovacao_confirmada"
TEMPLATE_EM_ANDAMENTO  = "os_diagnostico_iniciado"
TEMPLATE_PRONTO        = "os_veiculo_pronto"
TEMPLATE_PAGO          = "os_pagamento_confirmado"
TEMPLATE_LEMBRETE      = "os_lembrete_revisao"

def build_vars(template: str, os_row: OSTable, *, oficina_nome: str,
               base_url: str = "", mecanico_nome: str = "Mecânico") -> dict:
    # returns {"1": ..., "2": ..., ...} for the given template
```

### `os/models.py` additions

```python
class OSStatus(str, Enum):
    ...
    PAGO = "pago"           # NEW

class LembreteRevisao(BaseModel):
    id: UUID
    os_id: UUID
    cliente_telefone: str
    veiculo_descricao: str          # "Gol 2018"
    dias: Literal[30, 60, 90]
    enviar_em: datetime
    enviado: bool = False
    enviado_em: datetime | None = None
```

### `os/db.py` addition

```python
class LembreteRevisaoTable(Base):
    __tablename__ = "lembretes_revisao"
    id: Mapped[UUID]  (PK)
    os_id: Mapped[UUID]  (FK → ordens_servico.id)
    cliente_telefone: Mapped[str]  String(20)
    veiculo_descricao: Mapped[str]  String(120)
    dias: Mapped[int]
    enviar_em: Mapped[datetime]  DateTime(timezone=True), indexed
    enviado: Mapped[bool]  default False
    enviado_em: Mapped[datetime | None]
```

### `scheduler.py`

```python
def make_scheduler(settings: Settings) -> AsyncIOScheduler:
    # interval job: send_pending_lembretes every 5 minutes

async def send_pending_lembretes(settings: Settings) -> None:
    # get DB session → LembreteRepository.list_pending → send → mark_sent
```

---

## Dependencies

| Package | Version | Use |
|---------|---------|-----|
| `apscheduler` | `>=3.10,<4.0` | Embedded scheduler for reminder jobs |
| `httpx` | already pinned | Twilio REST API calls (no Twilio SDK needed) |

---

## Migration

New Alembic migration creates:

```sql
CREATE TABLE lembretes_revisao (
    id UUID PRIMARY KEY,
    os_id UUID NOT NULL REFERENCES ordens_servico(id),
    cliente_telefone VARCHAR(20) NOT NULL,
    veiculo_descricao VARCHAR(120) NOT NULL,
    dias INTEGER NOT NULL,
    enviar_em TIMESTAMP WITH TIME ZONE NOT NULL,
    enviado BOOLEAN NOT NULL DEFAULT FALSE,
    enviado_em TIMESTAMP WITH TIME ZONE
);
CREATE INDEX ix_lembretes_revisao_enviar_em ON lembretes_revisao (enviar_em);
```

---

## Setup steps (go-live)

1. Add to `.env`: `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_WHATSAPP_FROM`
2. Run `uv run alembic upgrade head`
3. Register WhatsApp sandbox number in Twilio console
4. For production: submit 8 template names to Meta via Twilio console; swap `TWILIO_WHATSAPP_FROM` to approved number
