# Phase 2 — Define: WhatsApp Automation (Module 5)

> Author: Nelson Dell · May 2026
> BSP: Twilio · Scheduler: APScheduler embedded in FastAPI

---

## Clarity Score: 14/15

| Dimension | Score | Notes |
|-----------|-------|-------|
| Problem clarity | 3/3 | Fully understood from Phase 1 |
| User clarity | 3/3 | Mechanic triggers, client receives |
| Scope clarity | 3/3 | 8 templates, no inbound, no UI |
| Data clarity | 2/3 | Twilio variable format confirmed via SDK docs |
| Success clarity | 3/3 | Every status transition → correct template, reminders fire on schedule |

---

## Requirements

### Functional

**FR-01** — On `criar_os` success, system SHALL send `os_chegada_confirmada` to client phone (background, non-blocking).

**FR-02** — On `enviar_aprovacao`, system SHALL send `os_aprovacao_link` with vehicle description, total value, and the approval URL (background, non-blocking). This replaces the current call that only passes `token`.

**FR-03** — On `POST /api/os/{id}/iniciar` (new route, transitions `aprovada → em_andamento`), system SHALL send `os_diagnostico_iniciado`.

**FR-04** — On `registrar_aprovacao` success (status → `aprovada`), system SHALL send `os_aprovacao_confirmada` with vehicle and total.

**FR-05** — On `POST /api/os/{id}/concluir` (new route, transitions `em_andamento → concluida`), system SHALL send `os_veiculo_pronto` AND persist three `LembreteRevisao` rows for 30, 60, and 90 days from now.

**FR-06** — On `POST /api/os/{id}/pagar` (new route, transitions `concluida → pago`), system SHALL send `os_pagamento_confirmado`. This route is the stub for the Module 4 Pix webhook; for Module 5 it is called manually.

**FR-07** — APScheduler SHALL poll the `lembretes_revisao` table every 5 minutes and send `os_lembrete_revisao` for any row where `enviar_em <= now()` and `enviado = false`, then mark the row `enviado = true`.

**FR-08** — All template sends SHALL be executed in a background task (FastAPI `BackgroundTasks` or APScheduler job). No HTTP route SHALL block on Twilio latency.

**FR-09** — On Twilio API error (non-2xx response or network exception), system SHALL retry up to 3 times with exponential backoff (1s, 2s, 4s) and log `ERROR` with `os_id`, `template`, `to`, and `reason` after the final failure.

**FR-10** — `WhatsAppClient` SHALL remain the single interface for all sends. `OSService` and routes SHALL never import `twilio` directly. The concrete implementation is injected via constructor (same pattern as today).

**FR-11** — A new `OSStatus.PAGO = "pago"` value SHALL be added. The `pagar` route enforces the `concluida → pago` transition; all other invalid transitions return HTTP 422.

### Non-functional

**NFR-01** — Template sends are background; all interactive routes return in < 2s regardless of Twilio latency.

**NFR-02** — Twilio credentials (`account_sid`, `auth_token`, `from_number`) are read from env vars only — never hardcoded, never logged.

**NFR-03** — `LembreteRevisao` rows are persisted in PostgreSQL/SQLite so reminders survive process restarts.

**NFR-04** — Switching from Twilio sandbox to production requires only env var changes (`TWILIO_WHATSAPP_FROM`, credentials) — zero code changes.

**NFR-05** — Unit tests use a mock `WhatsAppClient`; no test ever calls Twilio.

---

## Data models

### Config additions (replace `whatsapp_api_key`)

```python
class Settings(BaseSettings):
    twilio_account_sid: str | None = None
    twilio_auth_token: str | None = None
    twilio_whatsapp_from: str = "whatsapp:+14155238886"  # sandbox default
    # whatsapp_api_key removed
```

### New OSStatus value

```python
class OSStatus(str, Enum):
    ...
    CONCLUIDA = "concluida"
    PAGO = "pago"           # NEW
    CANCELADA = "cancelada"
```

### LembreteRevisao (new DB table)

```python
class LembreteRevisao(BaseModel):
    id: UUID
    os_id: UUID
    cliente_telefone: str        # E.164 +55...
    veiculo_placa: str
    veiculo_descricao: str       # "Gol 2018"
    dias: Literal[30, 60, 90]
    enviar_em: datetime          # concluida_em + timedelta(days=dias)
    enviado: bool = False
    enviado_em: datetime | None = None
```

### WhatsApp template variables by template

```python
# os_chegada_confirmada
{"1": oficina_nome, "2": veiculo_descricao}

# os_aprovacao_link
{"1": veiculo_descricao, "2": total_fmt, "3": aprovacao_url, "4": expira_fmt}

# os_aprovacao_confirmada
{"1": veiculo_descricao, "2": total_fmt}

# os_diagnostico_iniciado
{"1": veiculo_descricao, "2": mecanico_nome}

# os_veiculo_pronto
{"1": veiculo_descricao, "2": total_fmt}

# os_pagamento_confirmado
{"1": total_fmt}

# os_lembrete_revisao
{"1": veiculo_descricao, "2": str(dias)}
```

---

## API contracts

### POST /api/os/{id}/iniciar
- Auth: `get_current_oficina`
- Precondition: `status == aprovada`
- Effect: status → `em_andamento`, fires `os_diagnostico_iniciado` (background)
- Response 200: `{"status": "em_andamento"}`
- Response 422: `{"detail": "OS deve estar aprovada para iniciar"}`

### POST /api/os/{id}/concluir
- Auth: `get_current_oficina`
- Precondition: `status == em_andamento`
- Effect: status → `concluida`, fires `os_veiculo_pronto` (background), persists 3 `LembreteRevisao` rows
- Response 200: `{"status": "concluida", "lembretes_agendados": 3}`
- Response 422: `{"detail": "OS deve estar em andamento para concluir"}`

### POST /api/os/{id}/pagar
- Auth: `get_current_oficina`
- Precondition: `status == concluida`
- Effect: status → `pago`, fires `os_pagamento_confirmado` (background)
- Response 200: `{"status": "pago"}`
- Response 422: `{"detail": "OS deve estar concluida para registrar pagamento"}`

---

## Acceptance criteria

**FR-01:** Given a new OS is created with `telefone_cliente = "+5511999999999"`, when `criar_os` returns, then `WhatsAppClient.send_template` is called with `template="os_chegada_confirmada"` and `variables["1"]` contains the oficina name.

**FR-02:** Given an OS with itens and descrição, when `enviar_aprovacao` is called, then `send_template` receives `template="os_aprovacao_link"` and `variables["3"]` contains the approval URL with the token.

**FR-03/04:** Given an OS in `aprovada` status, when `POST /iniciar` is called, then status becomes `em_andamento` and `send_template` is called with `os_diagnostico_iniciado`.

**FR-05:** Given an OS in `em_andamento`, when `POST /concluir` is called, then 3 `LembreteRevisao` rows exist in DB with `dias` = 30, 60, 90 and `enviado = false`.

**FR-07:** Given a `LembreteRevisao` with `enviar_em` in the past and `enviado = false`, when the APScheduler job runs, then `send_template` is called with `os_lembrete_revisao` and the row is updated to `enviado = true`.

**FR-09:** Given Twilio returns a 500 error, when the send is retried 3 times and all fail, then an `ERROR` log entry contains `os_id`, `template`, and `reason`.

**FR-10:** Given `TWILIO_ACCOUNT_SID` and `TWILIO_AUTH_TOKEN` are set in env, when `WhatsAppClient.send_template` is called, then an HTTP POST is made to `https://api.twilio.com/...` — and no test imports `twilio` directly (all tests inject a mock).

---

## Files to create / modify

| File | Action |
|------|--------|
| `src/mecaniko/config.py` | Replace `whatsapp_api_key` with `twilio_account_sid`, `twilio_auth_token`, `twilio_whatsapp_from` |
| `src/mecaniko/whatsapp.py` | Add `TwilioWhatsAppClient(WhatsAppClient)` concrete impl + retry logic |
| `src/mecaniko/os/models.py` | Add `OSStatus.PAGO`, add `LembreteRevisao` Pydantic model |
| `src/mecaniko/os/db.py` | Add `LembreteRevisaoTable` SQLAlchemy table |
| `src/mecaniko/os/repository.py` | Add `LembreteRepository` (create 3 rows, list pending, mark sent) |
| `src/mecaniko/os/service.py` | Update `criar_os`, `enviar_aprovacao`, `registrar_aprovacao`; add `iniciar`, `concluir`, `pagar` |
| `src/mecaniko/os/routes.py` | Add `/iniciar`, `/concluir`, `/pagar` routes; wire template variables |
| `src/mecaniko/scheduler.py` | NEW — APScheduler setup, `send_pending_lembretes` job |
| `src/mecaniko/api/main.py` | Start/stop scheduler with app lifespan |
| `tests/os/test_whatsapp.py` | NEW — unit tests for TwilioWhatsAppClient (mocked HTTP) |
| `tests/os/test_service.py` | Extend with new status transitions + template call assertions |
| `tests/os/test_routes.py` | Extend with `/iniciar`, `/concluir`, `/pagar` routes |
| `tests/infra/test_scheduler.py` | NEW — scheduler job unit tests |
