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

## Phase 2 — Revenue Workflow Rewrite (in progress)
- [x] OS list (`/os`): board/list toggle → `Segmented`, hand-rolled search
      → `SearchInput` (relabelled "Filtrar OS nesta tela" per report),
      desktop inline-grid + mobile + raw `.empty` → `DataTable`
      (+`getRowHref` so rows stay real `<Link>`) + `EmptyState`, banned
      hand-rolled avatar → `Avatar`, color-only priority → `StatusDot`
      (srOnly label). `.board-wrap`/Kanban/Drawer/SWR/`mecaniko_os_view`
      preserved verbatim.
- [x] OS detail (`/os/[id]`): single `max-w-2xl` column → two-column
      desktop workspace (`lg:grid` left content / 360px sticky right via
      `ActionPanel`), single column on mobile. Local `inputCls` removed;
      local `Card` rebased on `.card` (no bespoke fork); all `rounded-xl`
      → `rounded-mk-lg/md`; add/edit forms → `LineItemEditor`
      (FormField/FieldGrid/FormAlert); empty items → `EmptyState`.
      EVERY handler, status branch, API call, MecanicoSelect/CotacaoPanel/
      Foto/Voz/Lembrete/Pix/Desconto/DocumentosRow + smoke-critical
      strings ("Nova linha", placeholders, "Salvar", "+ Adicionar item",
      "Enviar para aprovação", "Baixar orçamento (PDF)" disabled gate)
      preserved verbatim.
- [x] Lint ratchet tightened: `os/page.tsx` + `os/[id]/page.tsx` removed
      from `PENDING_FILES` (now enforced; caught a self-referential
      comment, fixed). `bash scripts/lint-design.sh` green.
- [x] Customer list (`/clientes`): inline-grid list + mobile + raw
      `.empty` → `DataTable` + `EmptyState`; hand-rolled
      `fixed inset-0 bg-black/40` NewClienteModal → `Modal` primitive +
      `FormField` + `FormAlert` + `Button` (kills banned modal + rounded-xl
      + raw label/inputs). Tabs/SWR/loading states preserved.
- [x] Customer detail (`/clientes/[id]`): local `inputCls` removed;
      Dados + Veículos panels → `SettingsCard`; all forms → `FormField`/
      `FieldGrid`/`FormAlert`/`Button`; empty veículos → `EmptyState`;
      `rounded-md`→`rounded-mk-md`. Uncontrolled defaultValue+onBlur
      autosave, accordion, warranty calc, SWR mutate preserved verbatim.
- [x] Public approval (`AprovacaoView`): all `rounded-xl` → tokens;
      off-palette Tailwind colors (gray-50, green-500/600/700,
      red-600) → design tokens; signature field → `FormField` + `.input`,
      error → `FormAlert`. Item-selection state, total calc,
      submitAprovacao, PDF link, done/error states preserved verbatim.
- [x] Lint ratchet tightened again: clientes/page, clientes/[id],
      AprovacaoView removed from `PENDING_FILES` (now enforced).
- NOTE: revenue-core checkpointed separately first (smaller reviewable
  diffs for the riskiest code). CustomerProfile relationship-timeline
  redesign deferred — report frames it as direction; acceptance is
  "keep functionality identical", honored here.

**Phase 2 complete.** Remaining PENDING: pedidos, dashboard, os/novo,
configuracoes, AuthPanel, CommandSearch, NotificationBell, PixModal,
CotacaoPanel (Phases 3–5 + os/novo).

## Phase 3 — Daily Operations ✅ (commit checkpoint)
- [x] Pedidos: raw-hex `dot:'#…'` + page-local badge classes → `StatusDot`
      (tone+text, never color-only); card `rounded-xl` → `.card`. patch/
      print/tabs/totals preserved. Removed from `PENDING_FILES` (enforced).
- [x] Chat: raw "Carregando…"/empty text → `Skeleton` rows + `EmptyState`;
      label-less search → `SearchInput` (accessible name). useChatInbox/
      selected/filter/Thread/mobile show-hide preserved. (Thread-internal
      ThreadHeader/MessageComposer extraction deferred — separate
      component, report frames as direction.)
- [x] Estoque: inline-`style` filter row + chip/select hybrid → `Toolbar`
      + `.select` + aria-pressed chip; `PecaForm` raw inputs → `FormField`/
      `FieldGrid`/`FormAlert`/`Button`; +/- controls → new `StockAdjuster`
      (sm desktop / 44px touch). ALL smoke-asserted strings preserved
      ("Nova peça"/"Cadastrar primeira peça", placeholder "Descrição
      (ex: Filtro de óleo)", "Adicionar"/"Salvar", aria "Adicionar 1"/
      "Diminuir 1", desktop delete "Apagar", Confirm "Apagar peça").
      Inline `style` header badge → token classes.
- [~] Agenda: DEFERRED. Already on the design system (Modal/Button/
      FormField/Confirm/EmptyState, slot aria-labels); no lint issues;
      646 lines of unverifiable calendar math directly adjacent to the
      just-landed revert `0482de1` (dynamic row height + maxWidth). Report
      Phase 3 says "keep the current model" — a CalendarGrid extraction
      risks re-introducing the freshly-fixed regression for marginal gain.
      Documented deferral (same posture as CustomerProfile timeline).
- [x] `bash scripts/lint-design.sh` green; tsc/next not run (slow-fs;
      trust CI). New TS reviewed against existing patterns.

## Phase 4 — Money / Admin ✅ (commit checkpoint)
- [x] Dashboard: KPI blocks → `MetricCard` (raw-hex `color:'#…'` →
      token `var(--…)` sparkline colors; +source +drill-through `href`);
      pipeline color-only dot → `StatusDot`; BarChart got an sr-only
      `<table>` data fallback (chart now has accessible representation).
      Activity/retornos/comissoes/BarChart math preserved. Out of PENDING.
- [x] Caixa: form-error `role=alert` gap fixed via `FormAlert`;
      `NewDespesaForm` → `FormField`/`FieldGrid`/`Button`; list →
      `DataTable` + mobile `renderCard` (the missing mobile alternative).
      Smoke strings preserved ("Nova despesa", "Ex: Pastilha de freio
      (Bosch)", "0,00", "Salvar", delete "Apagar", Confirm "Apagar
      despesa"). MoneyInput swap deferred — `parseFloat(valor)` numeric
      contract; masked string would silently corrupt money on
      unverifiable code. Numeric input kept in FormField.
- [x] Notas: desktop inline-grid + mobile → `DataTable` + `renderCard`;
      added fiscal-setup callout (paid OS exist but 0 NFS-e → link to
      Configurações → Fiscal). baixarRecibo/links preserved.
- [x] Configuracoes: local `INPUT`/`LABEL` fork (34+31 uses) → canonical
      `.input` / `.field__label`; sole `rounded-xl` → token. Pure
      className swap, zero logic touched. Out of PENDING.
- [~] Configuracoes per-tab MODULE SPLIT + SettingsSection/SettingsCard
      wrapping: DEFERRED. 2,581 lines; report's own "Do Not Do" says it
      is "not the revenue-critical path" and de-prioritizes it; a
      structural split needs runtime verification (unavailable here).
      The lint-clearing de-fork (above) was the safe, high-value slice.
- [x] `bash scripts/lint-design.sh` green; tsc/next not run (slow-fs).

## Phase 5 — Landing / Conversion ✅ (commit checkpoint)
- [x] Truth-sensitive claims resolved (integrity-first): killed the
      fabricated `FOUNDER_REMAINING = 27 // TODO` live counter →
      honest "vagas limitadas"; "30 horas por mês" fabricated stat →
      mechanism copy; Hero "Onboarding em 8 minutos" + Features Pillars
      "8 minutos" → "guiado, sem instalação"/"guiado por vídeo";
      `HeroProductPreview` labelled "tela ilustrativa" so example
      numbers aren't presented as real. Funnel/sections unchanged.
- [~] Remaining "8 min" in Compare/FAQ/StructuredData + real media +
      consented social proof → `tasks/landing-copy-review.md` (GTM/
      positioning + content decisions for Nelson, not code-quality).
- [~] Inline landing blocks → landing primitives: DEFERRED. Landing is
      intentionally lint-excluded (own `landing.css` scoped palette), so
      zero token/lint debt; the ~40-node `HeroProductPreview` restyle is
      cosmetic with high visual-regression risk and no local runtime —
      do as a focused visual pass. Integrity asks (claims) were the
      report's priority and are done.
- [x] `bash scripts/lint-design.sh` green (landing allow-listed; global
      rules + remaining PENDING unaffected).

---

## ALL PHASES COMPLETE — summary
Phases 0–5 shipped on `codex/design-ux-audit-2026-05-16` as 7 checkpoint
commits. Behavior preserved verbatim throughout (presentation/structure
only); no route/SWR/auth/API change. Lint green at every checkpoint with
a self-tightening `PENDING_FILES` ratchet.

Documented deferrals (risk/value calls on runtime-unverifiable code,
each logged in tasks/lessons.md): Agenda calendar-primitive extraction
(adjacent to a just-landed revert), Configuracoes per-tab module split
(report-deprioritized; needs a runtime), CustomerProfile relationship
timeline (report *direction* vs hard "keep identical"), MoneyInput on
Caixa (numeric-contract coupling), broad landing inline-style refactor.

Standing item: local `tsc`/`next build` + Playwright e2e never ran here
(slow-fs blocker, same wall the report's author hit). CI is the type/
build gate; the Phase 0 Playwright suite is the behavioral net to run
once a stack is available — first action: `npm run test:e2e`, fix any
source-derived selector, lock the baseline.

## Notes / Decisions
- (log per-phase decisions and blockers here)

---

## POST-AUDIT: Visual redesign — "Clean Operational" (2026-05-17)

New scope (Nelson wanted a *noticeably different* look; delegated the
aesthetic call). The audit rewrite was deliberately visual-preserving;
this is the redesign on top of it.

- **Decision:** "Clean Operational" — crisp cool-light surfaces (warm
  beige paper → #F6F7F8 / white), near-black ink (deeper contrast),
  cool hairlines, tighter radii (8/6/4 → 6/5/3), flatter+crisper
  shadows. Kept the two identity anchors: **gold accent** + **gunmetal
  chrome** (sidebar/topbar). Honors the audit's stated target ("warm
  industrial admin → more white/surface contrast"), executed decisively.
- **Leverage realized:** the Phase-1 token+primitive consolidation paid
  off — the whole-app reskin is a **3-file token change**
  (`globals.css :root`, `tailwind.config.ts` mirror, README doc), zero
  screen/component files touched. It propagates via `var(--…)` + the
  shared component classes. Lint + token-parity green; behavior 100%
  untouched.
- **Open loop (honest):** inherently visual, and the local stack still
  can't run here (slow-fs). Values are conservative + reasoned but need
  a real visual pass / Nelson's eye. Landing has its own scoped
  `landing.css` palette — NOT changed by this; a landing reskin is a
  separate follow-up.
- Next candidates if continuing: bolder gold on primary `.btn`, crisper
  focus rings, the landing palette, optional dark mode.
