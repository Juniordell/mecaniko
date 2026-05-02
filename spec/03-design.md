# Phase 3 — Design: OS Digital
> Module: Digital Service Order
> Author: Nelson Dell · April 2026

## Architecture Overview

```
┌─────────────────────────────────────────────────────────────────┐
│  Next.js 15 PWA (frontend/)                                     │
│  /os/novo → /os/[id] → /os (list)    /aprovacao/[token] (pub)  │
└────────────────────┬────────────────────────────────────────────┘
                     │ REST (JSON)
┌────────────────────▼────────────────────────────────────────────┐
│  FastAPI (src/mecaniko/api/)                                    │
│  POST /api/os          POST /api/os/{id}/fotos                  │
│  POST /api/os/{id}/voz POST /api/os/{id}/enviar-aprovacao       │
│  GET  /api/aprovacao/{token}                                    │
│  POST /api/aprovacao/{token}           (no auth)                │
└──┬──────────────────────────────────────────────┬──────────────┘
   │                                              │
┌──▼────────────────┐           ┌─────────────────▼──────────────┐
│  OSService        │           │  Background task               │
│  (business rules) │           │  ai.processar_voz()            │
│  - criar_os       │           │  - Whisper (transcription)     │
│  - enviar_aprova  │           │  - Claude Sonnet (classify +   │
│  - registrar_apr  │           │    generate descricao)         │
└──┬────────────────┘           └─────────────────┬──────────────┘
   │                                              │
┌──▼────────────────────────────────────────────▼──────────────┐
│  OSRepository / ClienteRepository / VeiculoRepository        │
│  (SQLAlchemy 2 async — all I/O goes through here)            │
└──┬─────────────────────────────────────────────┬────────────-┘
   │                                             │
┌──▼───────────┐                      ┌──────────▼─────────────┐
│  PostgreSQL  │                      │  Local storage (pilot) │
│  os, itens,  │                      │  /uploads/os/{id}/     │
│  veiculos,   │                      │  fotos + voz           │
│  clientes    │                      └────────────────────────┘
└──────────────┘
                    ┌─────────────────────────────┐
                    │  WhatsApp BSP (external)    │
                    │  WhatsAppClient.send()      │
                    │  → template: aprovacao_link │
                    │  → template: os_aprovada    │
                    └─────────────────────────────┘
```

---

## File Manifest

### New files — backend

| File | Responsibility |
|------|----------------|
| `src/mecaniko/database.py` | SQLAlchemy async engine, `SessionLocal`, `get_db` dependency |
| `src/mecaniko/auth.py` | `get_current_oficina` FastAPI dependency — API key → `Oficina` |
| `src/mecaniko/storage.py` | `save_file(file, prefix)` → local path; swappable to S3 |
| `src/mecaniko/whatsapp.py` | `WhatsAppClient.send_template(to, template, vars)` → BSP stub |
| `src/mecaniko/os/__init__.py` | Package marker |
| `src/mecaniko/os/models.py` | Pydantic schemas: `OrdemServico`, `ItemOS`, `OSStatus`, `TipoServico`, `CriarOSRequest`, `AprovarOSRequest`, `AprovacaoPublicView` |
| `src/mecaniko/os/db.py` | SQLAlchemy ORM tables: `OSTable`, `ItemOSTable` |
| `src/mecaniko/os/repository.py` | `OSRepository`: all async DB operations on OS/itens |
| `src/mecaniko/os/service.py` | `OSService`: criar, add_foto, processar_voz, enviar_aprovacao, registrar_aprovacao |
| `src/mecaniko/os/ai.py` | `transcrever_voz(url)` → Whisper; `gerar_descricao(transcript)` → Claude |
| `src/mecaniko/os/routes.py` | FastAPI router — all `/api/os` and `/api/aprovacao` endpoints |
| `src/mecaniko/clientes/__init__.py` | Package marker |
| `src/mecaniko/clientes/models.py` | Pydantic schemas: `Cliente`, `Veiculo`, `CriarClienteRequest` |
| `src/mecaniko/clientes/db.py` | SQLAlchemy ORM tables: `ClienteTable`, `VeiculoTable` |
| `src/mecaniko/clientes/repository.py` | `ClienteRepository`, `VeiculoRepository` |
| `migrations/env.py` | Alembic environment — imports all `db.py` metadata |
| `migrations/versions/001_create_tables.py` | Initial schema: clientes, veiculos, os, itens_os |

### New files — frontend

| File | Responsibility |
|------|----------------|
| `frontend/lib/api.ts` | Typed fetch client: `criarOS()`, `uploadFoto()`, `enviarAprovacao()`, `getAprovacao()`, `submitAprovacao()` |
| `frontend/app/os/page.tsx` | OS list page — active orders, status badges, sorted by date |
| `frontend/app/os/novo/page.tsx` | Create OS form — plate + client phone, multi-step |
| `frontend/app/os/[id]/page.tsx` | OS detail — photo upload, voice upload, item editor, send button |
| `frontend/app/aprovacao/[token]/page.tsx` | **Public** client approval page — no auth, server-rendered |
| `frontend/components/os/OSCard.tsx` | Single OS summary card for the list view |
| `frontend/components/os/FotoUpload.tsx` | Drag-or-tap photo upload with thumbnail preview |
| `frontend/components/os/VozUpload.tsx` | Record/upload voice note; shows transcription status |
| `frontend/components/os/ItemEditor.tsx` | Add/edit/remove ItemOS rows with live total |
| `frontend/components/os/StatusBadge.tsx` | Coloured pill for each OSStatus value |
| `frontend/components/aprovacao/AprovacaoView.tsx` | Quote display with per-item toggles and name field |
| `frontend/hooks/useOS.ts` | React hook: fetch OS, poll while `descricao_estruturada` is null |

### New files — tests

| File | Responsibility |
|------|----------------|
| `tests/os/test_models.py` | Pydantic validation: plate format, phone format, field constraints |
| `tests/os/test_repository.py` | Repository CRUD against SQLite (async) |
| `tests/os/test_service.py` | Service logic with mocked repository + mocked AI |
| `tests/os/test_routes.py` | FastAPI TestClient — all endpoints, including edge cases |
| `tests/os/test_ai.py` | AI functions with mocked Whisper + mocked Claude |
| `tests/clientes/test_models.py` | Pydantic validation for Cliente and Veiculo |
| `tests/clientes/test_repository.py` | Repo CRUD for clientes and veiculos |

### Modified files

| File | Change |
|------|--------|
| `src/mecaniko/api/main.py` | Add `database.init_db()` to lifespan; include `os_router` and auth middleware |
| `pyproject.toml` | Add `sqlalchemy[asyncio]`, `alembic`, `asyncpg`, `openai`, `python-multipart`, `aiofiles` to core deps |
| `src/mecaniko/config.py` | Add `database_url`, `openai_api_key`, `whatsapp_api_key`, `storage_path`, `base_url` |

---

## Data Flow (step by step)

### 1. Create OS
```
POST /api/os {telefone_cliente, placa, marca, modelo, ano}
  └─► auth.get_current_oficina(token) → Oficina
  └─► ClienteRepository.find_or_create(telefone, oficina_id) → Cliente
  └─► VeiculoRepository.find_or_create(placa, cliente_id, ...) → Veiculo
  └─► OSRepository.create(veiculo_id, mecanico_id, oficina_id) → OrdemServico
  └─► 201 { id, numero, status: "rascunho" }
```

### 2. Upload photos
```
POST /api/os/{id}/fotos (multipart, file)
  └─► auth.get_current_oficina(token) → verify OS belongs to oficina
  └─► storage.save_file(file, "os/{id}/fotos") → url
  └─► OSRepository.add_foto(os_id, url)
  └─► 200 { foto_url, total_fotos }
```

### 3. Attach voice + trigger AI
```
POST /api/os/{id}/voz (multipart, file)
  └─► storage.save_file(file, "os/{id}/voz") → url
  └─► OSRepository.set_voz_url(os_id, url)
  └─► BackgroundTasks.add_task(ai.processar_voz, os_id, url)
  └─► 202 { job_id, status: "processando" }

  [background]
  ai.processar_voz(os_id, url):
    └─► ai.transcrever_voz(url) → transcript  [Whisper API]
    └─► ai.gerar_descricao(transcript) → { tipo_servico, descricao }  [Claude]
    └─► OSRepository.set_ai_fields(os_id, transcript, tipo, descricao)
```

### 4. Send for approval
```
POST /api/os/{id}/enviar-aprovacao
  └─► OSService.enviar_aprovacao(os_id)
        validate: len(itens) > 0
        validate: descricao_estruturada is not None
        validate: status == rascunho
        generate token = uuid4()
        set token_expira_em = now() + 7 days
        link = f"{BASE_URL}/aprovacao/{token}"
  └─► WhatsApp.send_template(cliente.telefone, "aprovacao_link", { link, os_numero })
  └─► OSRepository.update(os_id, status=aguardando_aprovacao, token=token, expira_em=...)
  └─► 200 { token, link, whatsapp_enviado, expira_em }
```

### 5. Client approval (public)
```
GET /api/aprovacao/{token}
  └─► OSRepository.find_by_token(token)
        validate: token not expired
        validate: status == aguardando_aprovacao
  └─► 200 { AprovacaoPublicView — no PII except veiculo + oficina name }

POST /api/aprovacao/{token}
  └─► { itens_aprovados: [uuid...], assinatura_digital: "Nome Completo" }
  └─► OSService.registrar_aprovacao(token, itens_aprovados, assinatura, ip)
        validate: assinatura_digital not empty
        validate: len(itens_aprovados) > 0
        validate: token not expired + status == aguardando_aprovacao
        ItemOSRepository.mark_approved(itens_aprovados)
        OSRepository.update(os_id, status=aprovada, assinatura=..., aprovado_em=now(), ip=...)
  └─► WhatsApp.send_template(oficina.telefone, "os_aprovada", { os_numero, total_aprovado })
  └─► 200 { status: "aprovada", total_aprovado, aprovado_em }
```

---

## External Dependencies

| Package | Pin | Used for |
|---------|-----|----------|
| `sqlalchemy[asyncio]>=2.0,<3.0` | `2.x` | Async ORM — all DB access |
| `alembic>=1.13,<2.0` | `1.x` | Database migrations |
| `asyncpg>=0.29,<0.30` | `0.29` | Async PostgreSQL driver |
| `openai>=1.30,<2.0` | `1.x` | Whisper API for voice transcription |
| `python-multipart>=0.0.9,<0.1` | `0.0.9` | FastAPI file upload parsing |
| `aiofiles>=24.1,<25.0` | `24.x` | Async file I/O for storage |
| `httpx>=0.27,<0.28` | already present | WhatsApp BSP API calls |

---

## Auth Design (pilot)

Simple API key per oficina — no OAuth complexity:

```
Header: Authorization: Bearer <api_key_uuid>
          │
          ▼
auth.get_current_oficina(key) → ORM lookup → Oficina
```

- Keys generated on shop signup, stored hashed (bcrypt) in `oficinas` table
- Rate limit: 1000 req/hour per key (pilot: no enforcement yet, design only)
- Client approval page: **no key required** — token is the secret

---

## Setup Steps

1. Add deps: `uv add sqlalchemy[asyncio] alembic asyncpg openai python-multipart aiofiles`
2. Add env vars: `DATABASE_URL`, `OPENAI_API_KEY`, `WHATSAPP_API_KEY`, `STORAGE_PATH`, `BASE_URL`
3. Run `alembic init migrations` → configure `env.py`
4. Create migration: `alembic revision --autogenerate -m "create_os_tables"`
5. Apply: `alembic upgrade head`
6. Wire `os_router` into `api/main.py`

---

## Key Design Decisions

| Decision | Choice | Reason |
|----------|--------|--------|
| Storage | Local disk (`/uploads/`) | Pilot: zero cost, zero ops. Swap to S3 at 30+ shops |
| AI processing | FastAPI `BackgroundTasks` | No extra infra; acceptable for < 30 shops; swap to Celery later |
| Client approval auth | Token-only (no login) | Veteran owner can't be asked to create an account to approve a quote |
| WhatsApp client | Stub with `httpx` | BSP provider not yet decided (open question from brainstorm) |
| Plate validation | Regex in Pydantic validator | Both old (ABC-1234) and Mercosul (ABC1D23) formats supported |
| AI prompt language | pt-BR, shop vocabulary | Agent tool docstrings and prompts are always in pt-BR |

---

**Gate:** Approve file manifest → proceed to `/build`
