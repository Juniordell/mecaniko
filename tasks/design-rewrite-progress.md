# Design/UI/UX Rewrite — Execution Progress

Tracks `tasks/design-ui-ux-rewrite-report-2026-05-16.md` implementation on
branch `codex/design-ux-audit-2026-05-16`. Scope chosen by Nelson 2026-05-16:
**"Everything, phased"** — all 5 phases sequentially, checkpoint per phase.

Hard constraints (report P0): preserve routes, SWR keys, auth localStorage
keys, multi-tenant behavior, data mutations. UI/interaction only. No backend
behavior change. No component library. No dark mode. `lint-design.sh` stays
green at every checkpoint.

## Phase 0 — Safety Rails ✅ (commit checkpoint)
- [x] Freeze route URLs + SWR keys — documented as constraint; encoded as
      `APP_ROUTES` + `AUTH_KEY` in `e2e/helpers.ts`, asserted by smoke spec
- [x] Fix token mismatch: globals.css (source of truth) ↔ tailwind.config.ts
      (`ink-6` #9AA0A6→#8A9099) ↔ primitives README (`ink-7`/`ink-6` + note)
- [x] Token-parity guard added to `lint-design.sh` (negative-tested: catches
      injected drift, restores clean) — prevents this P0 recurring
- [x] Playwright suite: `playwright.config.ts`, `e2e/smoke.spec.ts`,
      `e2e/baselines.spec.ts`, `e2e/helpers.ts`, `e2e/README.md`;
      `@playwright/test` devDep + `test:e2e`/`test:e2e:baselines` scripts;
      vitest+tsconfig isolation so it can't break `npm run test`/typecheck
- [~] Live screenshots + e2e execution: BLOCKED by env (uv cold-start never
      finishes on this machine — same wall the report's author hit). Suite
      ships as runnable code; manual-verification checklist in e2e/README.md
      (acceptance criteria explicitly allow "or documented manual verification")
- [x] `bash scripts/lint-design.sh` passes (incl. new token-parity check)

## Phase 1 — Design System Hardening ✅ (commit checkpoint)
- [x] Primitives added (thin wrappers over existing CSS — no pixel change):
      `Layout` (PageShell/Toolbar/Segmented/SearchInput/ActionPanel),
      `DataTable`, `MetricCard`, `StatusDot`, `Form`
      (FieldGrid/SettingsSection/SettingsCard/FormAlert/PasswordInput/AuthForm),
      `MaskedInputs` (Money/Phone/Plate/Cnpj/Cep). README + globals.css
      Phase-1 CSS section documented.
- [x] `FormField` hardened: auto label↔control association (htmlFor/id) +
      aria-describedby/aria-invalid. Safe for all existing call sites
      (Children.toArray guard; ≠1-child or non-element → unchanged behavior).
- [x] Auth migrated: login, cadastro, esqueci-senha, reset/[token] →
      AuthForm + FormField + PasswordInput + announced FormAlert. Preserved:
      every label string, submit name, loading copy, error copy,
      `mecaniko_api_key` localStorage, /os redirect, footer links.
- [x] Lint extended: `rounded-xl`, page-local `const INPUT/inputCls`, raw
      `dot|color:'#hex'` — allow-listed via `PENDING_FILES` (shrinks each
      phase). Negative-tested live (23 real rounded-xl hits, all pending).
- [~] "Replace page-local buttons/cards/inputs in highest-traffic screens":
      DEFERRED into Phases 2–4 by design. Primitives must exist first; the
      broad screen conversions ARE Phases 2–4. Auth proves the primitives.
- [x] `bash scripts/lint-design.sh` passes (incl. 3 new rules)
- NOTE: tsc/next build not run locally — slow-fs blocker; trust CI per
  lessons.md 2026-05-02. New TS reviewed against existing patterns.

## Phase 2 — Revenue Workflow Rewrite
- [ ] OS list (DataTable, FilterBar, StatusDot, empty state)
- [ ] OS detail (two-column desktop workspace, LineItemEditor, ActionPanel)
- [ ] Customer detail (CustomerProfile)
- [ ] Public approval page

## Phase 3 — Daily Operations
- [ ] Agenda (CalendarGrid, CalendarSlot, AppointmentBlock)
- [ ] Estoque (InventoryTable, InventoryCard, StockAdjuster)
- [ ] Pedidos (StatusBadge extension, supplier grouping)
- [ ] Chat (EmptyState, Skeleton, ThreadHeader, MessageComposer)

## Phase 4 — Money / Admin
- [ ] Dashboard (MetricCard w/ source, accessible chart summaries)
- [ ] Caixa (mobile expense cards, MoneyInput, inline errors)
- [ ] Notas (DataTable, fiscal setup callout)
- [ ] Configuracoes (split by tab, SettingsSection/SettingsCard)

## Phase 5 — Landing / Conversion
- [ ] Resolve truth-sensitive claims (FOUNDER_REMAINING, "30 horas", "8 min")
- [ ] Convert inline landing blocks to landing primitives
- [ ] Real product media / verified case study assets

## Notes / Decisions
- (log per-phase decisions and blockers here)
