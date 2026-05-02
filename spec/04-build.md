# Phase 4 — Build

> Use `/build` to start this phase.

## Implementation Log

### Iteration 1 — Core models + infra (pre-session)
- [x] test-writer: tests for `clientes/models`, `os/models`, `database`, `storage`, `config`
- [x] implementer: `clientes/db.py`, `clientes/models.py`, `clientes/repository.py`, `database.py`, `storage.py`, `config.py`
- [x] All tests passing: ✓

### Iteration 2 — OS repository (pre-session)
- [x] test-writer: `tests/os/test_repository.py` — async SQLite CRUD
- [x] implementer: `os/db.py`, `os/repository.py`
- [x] All tests passing: ✓

### Iteration 3 — OS service layer
- [x] test-writer: `tests/os/test_service.py` — mocked repos + whatsapp
- [x] implementer: `os/service.py` — `criar_os`, `enviar_aprovacao`, `registrar_aprovacao`
- [x] All tests passing: ✓

### Iteration 4 — AI module
- [x] test-writer: `tests/os/test_ai.py` — mocked Whisper + Claude
- [x] implementer: `os/ai.py` — `transcrever_voz`, `gerar_descricao`
- [x] All tests passing: ✓

### Iteration 5 — Routes + auth + whatsapp stub
- [x] test-writer: `tests/os/test_routes.py` — FastAPI TestClient, mocked service
- [x] implementer: `os/routes.py`, `auth.py`, `whatsapp.py`
- [x] All tests passing: ✓

### Iteration 6 — Migrations + frontend
- [x] `alembic.ini`, `migrations/env.py`, `migrations/versions/001_create_tables.py`
- [x] `frontend/lib/types.ts`, `lib/sse.ts`, `lib/api.ts`
- [x] `frontend/hooks/useOS.ts`
- [x] `frontend/components/os/` (StatusBadge, OSCard, FotoUpload, VozUpload, ItemEditor)
- [x] `frontend/components/aprovacao/AprovacaoView.tsx`
- [x] `frontend/app/os/page.tsx`, `os/novo/page.tsx`, `os/[id]/page.tsx`
- [x] `frontend/app/aprovacao/[token]/page.tsx`

## Issues Encountered

| Issue | Solution | Lesson |
|-------|----------|--------|
| `tests/os/` shadowed stdlib `os` module | Added `tests/__init__.py` — forces pytest to import as `tests.os.*` | Test dirs must not match stdlib module names; add top-level `__init__.py` |
| Missing `whatsapp` mock in `service` fixture | Added `mock_whatsapp` fixture + injected into `service` | Every external collaborator the service owns must be injectable and mocked in tests |
| langsmith pytest plugin caused filesystem timeout | Added `-p no:langsmith` to `addopts` in `pyproject.toml` | Disable unrequired pytest plugins to prevent startup failures |
| `openai` import timeout (`eval_update_params.py`) | Re-ran `uv sync` after accidental version bump; file became readable | Never use `uv pip install --force-reinstall` for pinned packages — use `uv sync` |
| `import openai` at module level caused collection-time timeout, blocking entire test suite | Used Python module `__getattr__` in `ai.py` to defer import; function bodies use local `import openai as _openai` | Heavy packages with cold-read timeout must use lazy module-level `__getattr__`; tests can still patch `module.openai.Class` |
| Ruff: 21 errors in `test_routes.py` (N806, F811, I001, F841) | Renamed mock variables to lowercase (`mock_svc_cls`), removed local `get_session` re-imports, fixed import order | Ruff N806 requires lowercase for all variables in `with patch() as MockFoo` blocks |
| `fastapi` not installed (optional dep) | Moved to core `dependencies` in `pyproject.toml` | A package needed by any feature under `src/` is a core dep, not optional |
| Root `.gitignore` had bare `lib/` blocking `frontend/lib/` | Changed to `/lib/` to scope to project root | Gitignore entries without leading `/` are recursive — scope with `/` for top-level-only |

---

**Gate:** All tests pass, ruff clean, mypy clean → proceed to `/ship`
