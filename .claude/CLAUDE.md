# Mecaniko

## Project
- **Description:** SaaS vertical para oficinas mecânicas independentes no Brasil
- **Author:** Nelson Dell
- **Stack:** Python · FastAPI · SQLAlchemy (async) · Pydantic · Next.js · Tailwind · SWR

## Architecture
- FastAPI API: `src/mecaniko/api/main.py` — runs on port 8000
- Next.js App: `frontend/app/(app)` — runs on port 3000, Bearer-token auth via `api_key`
- Storage abstraction: `src/mecaniko/storage.py` (LocalStorage in dev, S3/R2 in prod via `STORAGE_BACKEND=s3`)
- Email: `src/mecaniko/email.py` (Resend in prod, logging stub in dev)
- WhatsApp: Twilio Tech Provider — `src/mecaniko/whatsapp.py` (outbound), `api/routes/twilio_*.py` (inbound + status)
- Multi-tenant: every business table has `oficina_id`; multi-user via `usuarios` + `memberships`
- Rate limiting: `src/mecaniko/rate_limit.py` (slowapi, IP keyed via X-Forwarded-For)
- Security headers: `src/mecaniko/api/security_headers.py` (HSTS only when `ENVIRONMENT=production`)

### Frontend primitives
- `frontend/components/primitives/` — `Modal`, `Confirm` (use over `window.confirm`), `Toast`, `FormField`, `Spinner`, `Skeleton*`, `EmptyState`, `Button`
- Design tokens defined in `frontend/app/globals.css` + `frontend/tailwind.config.ts`; CI lint in `frontend/scripts/lint-design.sh` blocks regressions
- Server state via SWR (`frontend/lib/cache.ts`); never call `frontend/lib/api.ts` directly from a component

## Rules
1. **Multi-tenant scoping is non-negotiable** — every lookup by ID must accept `oficina_id` and 404 on mismatch. See `tasks/lessons.md` 2026-05-12.
2. **Pydantic at the boundary** — all `Request`/`Response` models typed; bodies validated automatically by FastAPI.
3. **Storage abstraction hides URL shape** — callers pass `file.filename` (untrusted) to `storage.save()`; the backend sanitizes.
4. **Conventional commits** — `type(scope): description`. Types: `feat`, `fix`, `docs`, `test`, `refactor`, `chore`, `style`, `perf`, `security`. One logical change per commit.
5. **Conventional commits, conventional file changes** — bug fix doesn't need cleanup; one-shot doesn't need a helper. No premature abstraction.
6. **No new `window.confirm` / `window.prompt`** — use the `useConfirm()` hook + `ConfirmProvider`.
7. **Errors at the boundary, not silent** — `catch {/* silent */}` is forbidden. Either `toast.error(...)`, set an inline `aria-live` error, or re-raise.
8. **Self-improving** — when corrected, append a rule to `tasks/lessons.md` with **Why:** and **How to apply:** lines.

## Commands
```bash
uv run uvicorn src.mecaniko.api.main:app --reload --port 8000  # FastAPI
cd frontend && npm run dev                                     # Next.js on :3000
cd frontend && npm run test -- --run                           # Frontend tests
cd frontend && bash scripts/lint-design.sh                     # Design-system lint (CI)
uv run pytest --tb=short                                       # Unit tests
```

## Subagents (rarely needed — most tasks fit in main context)
- `codebase-explorer` → multi-step exploration before a non-trivial task
- `test-writer` / `implementer` → TDD isolation when explicitly requested

## Punchlists & reports
- `tasks/lessons.md` — rules captured after corrections
- `tasks/design-audit.md` / `tasks/landing-audit.md` / `tasks/seo.md` — outstanding work
- `temp/security-audit-2026-05-11.md` / `temp/app-audit-2026-05-12.md` — security + UX audits with file:line citations

## Context compaction instructions
When summarizing this conversation:
- Preserve all architectural decisions and their rationale
- Keep all error messages and their solutions
- Preserve the list of modified files and their responsibilities
- Keep lessons learned from mistakes
- Summarize exploration attempts briefly — outcomes matter, not paths
