# E2E — design-rewrite safety net

Phase 0 of the 2026-05-16 design/UI/UX rewrite
(`tasks/design-ui-ux-rewrite-report-2026-05-16.md`).

These tests exist for one reason: the rewrite changes how every screen
**looks**, and must not change how it **behaves**. They assert behavioral
contracts — frozen routes, the auth `localStorage` key, and the core
operational happy paths — using user-visible Portuguese copy and ARIA
roles, never CSS classes or DOM shape (those will all change).

## What's here

| File | Asserts |
|---|---|
| `smoke.spec.ts` | auth (signup→/os, login error), route freeze, OS create+item+orçamento gate, estoque CRUD+stock adjust, caixa expense CRUD |
| `baselines.spec.ts` | full-page PNGs of the 9 rewrite-target screens × 4 widths (reference only, never fails) |
| `helpers.ts` | `signup()`, `createOS()`, `AUTH_KEY`, `APP_ROUTES` (the frozen list) |

## Running

The suite needs **both** servers up first (no webServer auto-start — see
`playwright.config.ts` for why):

```bash
# terminal 1
uv run uvicorn src.mecaniko.api.main:app --port 8000
# terminal 2
cd frontend && npm run dev            # Next on :3000

# terminal 3 (one-time)
cd frontend && npm i && npx playwright install chromium
cd frontend && npm run test:e2e               # functional smoke
cd frontend && npm run test:e2e:baselines     # capture visual baselines
```

Override the URL with `BASE_URL=https://staging…  npm run test:e2e`.

## Status / known blocker (2026-05-16)

The selectors were derived from source and the suite was committed, but it
was **not executed against a live stack in the authoring environment**:
`uv` cold-start does not finish within a reasonable window on the primary
dev machine (the original audit hit the same wall — see the report's
"Verification Notes" and `tasks/design-rewrite-progress.md`). This is an
environment issue, not a code issue. **First action when the stack runs:
`npm run test:e2e`, fix any selector that source-reading got wrong, then
treat the suite as the locked baseline.**

Until then, the acceptance criterion "critical flows have tests **or
documented manual verification**" is met by the checklist below.

## Manual verification checklist (per rewritten screen)

Before merging any screen rewrite, on 375 / 768 / 1024 / 1440 px:

- [ ] **Auth** — signup lands on `/os`; bad login shows "Email ou senha
      incorretos"; `localStorage["mecaniko_api_key"]` set after signup.
- [ ] **Routes** — every path in `APP_ROUTES` loads without bouncing to
      `/login`; URL unchanged.
- [ ] **OS** — `/os/novo` creates an OS and redirects to its detail; on a
      fresh OS "Baixar orçamento (PDF)" is disabled and "Enviar para
      aprovação" shows; adding a line item enables the orçamento button.
- [ ] **Estoque** — create a peça, `+1`/`-1` adjust quantity, delete with
      the Confirm dialog ("Apagar peça").
- [ ] **Caixa** — create a despesa, it appears, delete it.
- [ ] Every icon-only control has an accessible name (aria-label).
- [ ] Mobile primary/action tap targets ≥ 44px.
- [ ] `bash scripts/lint-design.sh` green.
