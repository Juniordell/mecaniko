# Internal Pages UI/UX Audit - 2026-05-24

Scope: all authenticated Mecaniko pages in `frontend/app/(app)`.

Register: product UI. Skill used: `impeccable audit`.

## Executive Summary

Mecaniko's internal app is already moving in the right direction: design-system lint passes, token parity is enforced, core primitives exist, and several high-traffic pages now use shared components such as `DataTable`, `MetricCard`, `FormField`, `EmptyState`, `Confirm`, `Skeleton`, `StatusDot`, and `MaskedInputs`.

The main risk is not taste. The risk is uneven migration. Some pages feel like a modern operational SaaS, while others still carry page-local form systems, hardcoded layout rules, small mobile actions, and very large modules. For a full rewrite, the safe path is to preserve the current visual vocabulary and migrate page families into shared workflow primitives before adding bolder visual polish.

## Audit Health Score

| Dimension | Score | Notes |
| --- | ---: | --- |
| Accessibility | 3 / 4 | Good use of labels, empty states, confirmations, chart fallback, and status text. Needs touch-target and custom-control cleanup. |
| Performance | 2 / 4 | No obvious asset bloat, but `configuracoes/page.tsx` is 2,582 lines and local build/type verification did not complete during the audit window. |
| Theming | 3 / 4 | Tokens and design lint are strong. A few raw brand hexes, gradients, and local input classes remain. |
| Responsive design | 2 / 4 | Mobile cards exist in many places, but Chat height, Caixa delete action, Agenda calendar, and raw Nova OS form still need attention. |
| Anti-patterns | 3 / 4 | The product mostly avoids marketing-style dashboard UI. Dashboard still has one hero-like metric band and decorative chart gradient. |

Total: 13 / 20 - Acceptable, with focused rewrite opportunities.

## Research Baseline

The audit was benchmarked against current product design-system patterns:

- Shopify Polaris emphasizes reusable components for accessibility and consistency, while still requiring task-flow testing after integration. This matches Mecaniko's primitive strategy, but the remaining raw forms and custom tables should be retired.
- Shopify's app form guidance recommends progressive disclosure, sectioned forms for more than five inputs, and avoiding large max-size modals for complex forms. This is directly relevant to `Nova OS`, `Configuracoes`, and fiscal/integration settings.
- Atlassian's grid guidance separates fluid grids for information-dense operational pages from fixed-wide grids for data tables and fixed-narrow grids for content-heavy pages. Mecaniko should use this distinction instead of per-page max-width and inline grid decisions.
- Apple's HIG and modern mobile SaaS patterns reinforce generous touch targets, safe-area awareness, and platform-native interaction expectations. Chat and destructive mobile actions are the clearest misses.
- Material Design 3's public docs continue to frame Material as an adaptable system of guidelines, components, and tools, but its strongest lesson for this app is not "look like Material"; it is to treat component behavior, accessibility, and state as system concerns.

References:

- https://polaris-react.shopify.com/foundations/accessibility
- https://shopify.dev/docs/apps/design/user-experience/forms
- https://atlassian.design/foundations/grid-beta/
- https://developer.apple.com/design/human-interface-guidelines/
- https://m3.material.io/

Research refresh on 2026-05-25:

- Shopify's current Polaris direction is a unified, stable component system across Shopify surfaces, with web components and app-wide consistency as the default direction. Mecaniko should keep strengthening its own primitives instead of adding another UI framework.
- Shopify's 2026 changelog continues that direction with migration guidance toward Polaris web components for common controls such as buttons, checkboxes, text fields, banners, and views. The applicable lesson for Mecaniko is component reuse and predictable behavior, not visual imitation.
- Atlassian's spacing foundation uses an 8px base, explicit space tokens, and layout grouping/proximity rules to improve scanability. This directly supports the current Mecaniko token/lint strategy.
- Apple's HIG accessibility guidance reinforces intuitive, perceivable, adaptable interfaces. In this branch, that maps to touch target cleanup, safe-area chat sizing, field feedback, and keyboard activation for clickable data rows.

Additional references:

- https://www.shopify.com/partners/blog/polaris-goes-stable-the-future-of-shopify-app-development-is-here
- https://shopify.dev/changelog/polaris-web-components-migration-guides-now-available-for-checkout-and-customer-account-ui-extensions
- https://design-system-docs-proxy.services.atlassian.com/foundations/spacing/
- https://developer.apple.com/design/human-interface-guidelines/accessibility

## What Is Working

- `frontend/scripts/lint-design.sh` passes, including token parity and pending allow-list checks.
- No new `window.confirm`, `window.prompt`, or `window.alert` usage was found in the audited app/components scan.
- Shared primitives are now substantial: `DataTable`, `MetricCard`, `PageShell`, `Toolbar`, `FieldGrid`, `ActionPanel`, `StatusDot`, `MaskedInputs`, `LineItemEditor`, and `StockAdjuster`.
- `Dashboard` includes an accessible screen-reader table for the decorative bar chart.
- `OS` list, `Notas`, `Clientes`, and parts of `Caixa` are already close to a consistent internal SaaS pattern.
- Empty/loading states are generally present, useful, and Portuguese-first.

## Implementation Progress On Branch

Branch: `codex/implement-internal-ui-audit`.

Closed or materially improved:

- P1.2: `Caixa` mobile destructive actions now use touch-sized controls; KPI cards use `MetricCard`; money entry uses BR parsing.
- P1.3: `Chat` now uses a safe-area-aware `chat-shell` class instead of a hardcoded viewport height.
- P1.4: `Configuracoes` has been split into focused components for fornecedores, conta, equipe/usuários, atividade, integration cards, integration test panels, and save-row feedback. The old dead standalone mechanics panel was removed.
- P1.5: `Nova OS` now uses shared page/form primitives, masked phone/plate inputs, normalized plate submission, and `FormAlert`.
- P2.1: OS detail utility typo fixed.
- P2.2: `Estoque` desktop table migrated to `DataTable`; part pricing uses BR money input/parsing.
- P2.4 and P2.5: Dashboard hero-like metric band replaced with a compact operational strip; decorative gradient bar replaced with tokenized styling.
- P2.6: Integration brand colors moved to CSS variables.
- P2.7: `DataTable` rows/cards now support Enter/Space keyboard activation when clickable, and `components/primitives/README.md` now documents the row navigation/action contract before the component becomes universal.
- P2.8: Cliente detail blur-save fields now expose saving/saved/error feedback.
- P2.3: Agenda now has a `ScheduleGrid` component with extracted day columns, appointment blocks, tokenized grid CSS, dense-schedule lane layout for overlapping appointments, and richer time/status/duration labels.
- P3.1: Added `PRODUCT.md` and `DESIGN.md` so future Impeccable work has explicit product and design context.
- P3.2: Internal routes now use `PageShell` consistently across dashboard, agenda, caixa, clientes, cliente detail, configurações, estoque, notas, OS detail, Nova OS, pedidos, and loading states. A scan for legacy `.content` / `.page-header` wrappers in `frontend/app/(app)` is clean.
- P3.3: High-visibility page, overlay, and drawer loading/error states now use shared primitives, including cliente detail, chat inbox/thread, command search, notification popovers, OS drawer, settings controls, agenda forms, and page-level errors.

Still open:

- P1.1: full Next build/type/browser verification is still not complete in the local environment; design lint, TSX syntax checks, `loadConfig`, and `next info` pass. Retried on 2026-05-25 with `NEXT_TELEMETRY_DISABLED=1 npm run build`; it still printed only `next build` and stalled for 30 seconds before being killed. Follow-up diagnosis found two startup blockers: `require('@sentry/nextjs')` hangs synchronously when no DSN is configured, and Next's local TS config loader hangs on `next.config.ts`. `instrumentation.ts` now skips Sentry imports unless `NEXT_PUBLIC_SENTRY_DSN` or `SENTRY_DSN` is present, and the config has moved to `next.config.mjs`, which makes `loadConfig` and `next info` deterministic again. A deeper dev trace shows the child process opens port 3000 and logs `Starting...`, then stalls while setting up request handlers; HTTP connects but receives no bytes. `tsc` crawls through Next declaration files without finishing in the local window, and `vitest --run` also stalls after Vite startup output. Runtime/browser QA remains blocked by local frontend tooling.
- Runtime/browser QA for the Agenda dense-schedule layout and DataTable assistive-technology behavior remains tied to P1.1. Static implementation and documentation work is complete.

## P1 Findings

### P1.1 Build and type verification did not complete

Evidence: `cd frontend && npm run build` produced only `next build` output and did not finish within the audit window; `npx tsc --noEmit --pretty false` also did not finish before being stopped. A later instrumented TypeScript run showed progress through Next declaration files but did not reach diagnostics in the local window. `next dev` opens port 3000 and logs `Starting...`, but `curl http://127.0.0.1:3000/` connects and receives no bytes before timing out. Turbopack reaches `Compiling instrumentation Node.js ...` with `instrumentation.ts` present, and still stalls after `Starting...` when `instrumentation.ts` is temporarily removed for diagnosis. `npm run test -- --run` stalled after Vite startup output.

Impact: A UI rewrite cannot be declared safe until build/type checks complete reliably. This is especially important because several internal pages are client-heavy and use shared primitives across routes.

Recommendation: treat this as a local tooling/runtime release gate, not a page-level UI issue. Next steps are to reproduce under a clean Node 20 environment or CI runner, then decide whether to pin a supported Node version, upgrade Next from 15.5.15, or isolate the Next dev router setup path. Browser QA should wait for a request that returns HTML, not only for the port to listen.

### P1.2 Caixa mobile destructive action is too small

Evidence:

- `frontend/app/(app)/caixa/page.tsx:69` defines `deleteBtn`.
- `frontend/app/(app)/caixa/page.tsx:74` uses `h-control-sm w-7`.
- `frontend/app/(app)/caixa/page.tsx:197` reuses the same delete button inside the mobile card.

Impact: A destructive action is below comfortable touch size on mobile and is visually easy to miss beside the amount. This creates accidental-tap and missed-action risk.

Recommendation: split desktop and mobile action rendering, or make `deleteBtn` size-aware. Mobile should use the app's touch target token and a clearer destructive affordance.

### P1.3 Chat ignores bottom navigation and safe area

Evidence:

- `frontend/app/(app)/chat/page.tsx:29` uses `h-[calc(100vh-52px)]` for both mobile and desktop.

Impact: On mobile, this can compete with the app shell and bottom nav, creating hidden thread content, double scroll, or a composer that feels pinned under chrome.

Recommendation: define app-shell layout variables for top/bottom chrome and use `dvh`/safe-area aware sizing. Chat should own its internal scroll regions without hardcoding the global viewport.

### P1.4 Configuracoes is too large to safely evolve

Evidence:

- `frontend/app/(app)/configuracoes/page.tsx` is 2,582 lines.
- `frontend/app/(app)/configuracoes/page.tsx:2539` renders a side-nav plus seven sections from one module.
- `frontend/app/(app)/configuracoes/page.tsx:2564` wraps all section bodies inside one large card.

Impact: Settings is a high-risk workflow area: oficina, fiscal, equipe, fornecedores, integrações, activity, and account state all live together. This slows reviews and makes accessibility, loading, error, and dirty-state behavior hard to guarantee.

Recommendation: extract each settings section into its own component/module, then standardize on `SettingsSection`, `SettingsCard`, `FormField`, `FormAlert`, and a shared save-state pattern.

### P1.5 Nova OS still has a page-local form system

Evidence:

- `frontend/app/(app)/os/novo/page.tsx:95` defines `inputCls`.
- `frontend/app/(app)/os/novo/page.tsx:120` through `frontend/app/(app)/os/novo/page.tsx:232` render raw labels, inputs, select, and textarea.
- `frontend/app/(app)/os/novo/page.tsx:235` shows a plain paragraph error.

Impact: New OS creation is a core workflow, but it lags behind the current primitives. It misses the consistency, error treatment, masking, spacing, and future validation hooks that other forms are starting to use.

Recommendation: rewrite this page first with `PageShell`, `FieldGrid`, `FormField`, `PhoneInput`, `PlateInput`, and `FormAlert`. Keep the existing lookup behavior, but move form presentation into the shared pattern.

## P2 Findings

### P2.1 OS detail has a typo in a utility class

Evidence:

- `frontend/app/(app)/os/[id]/page.tsx:268` uses `mt-0.5st`.

Impact: Tailwind ignores the class, so the intended margin does not apply. Small, but this is exactly the kind of polish regression the design lint should eventually catch.

Recommendation: fix to the intended spacing token and add typo scanning for unknown utility suffixes if feasible.

### P2.2 Estoque duplicates table behavior instead of using DataTable

Evidence:

- `frontend/app/(app)/estoque/page.tsx:188` starts a custom desktop `.list`.
- `frontend/app/(app)/estoque/page.tsx:191` and `frontend/app/(app)/estoque/page.tsx:204` repeat inline grid templates.

Impact: `DataTable` already exists and claims this exact migration surface. Keeping a custom table increases drift in responsive behavior, ARIA, spacing, and future sort/filter upgrades.

Recommendation: migrate `Estoque` to `DataTable`, preserving `StockAdjuster` as the action cell.

### P2.3 Agenda calendar is custom and style-heavy

Evidence:

- `frontend/app/(app)/agenda/page.tsx:187` starts a custom desktop grid with inline `gridTemplateColumns`.
- `frontend/app/(app)/agenda/page.tsx:280` repeats mobile grid layout inline.
- `frontend/app/(app)/agenda/page.tsx:403` through `frontend/app/(app)/agenda/page.tsx:422` paint appointments with inline positioning, color, and typography.

Impact: The calendar is usable, but it is hard to theme, hard to adapt to dense schedules, and easy to regress on mobile. A calendar is the one place custom layout is justified, but it needs to become a named primitive.

Recommendation: extract `ScheduleGrid`, `ScheduleDayColumn`, and `AppointmentBlock` with tokenized dimensions and documented inline-style exceptions.

### P2.4 Dashboard has one internal-app hero pattern

Evidence:

- `frontend/app/(app)/dashboard/page.tsx:282` renders `dash-brief`.
- `frontend/app/(app)/dashboard/page.tsx:288` makes the monthly revenue the dominant page signal.

Impact: It is visually stronger than the rest of the operational UI and starts to feel like a marketing hero. For workshop owners, the top of Dashboard should prioritize work to do now, exceptions, and money in context.

Recommendation: turn this into a compact operational command strip: "Hoje", "Em atraso", "Aguardando peça", "A receber", and "Retornos". Keep revenue visible but not oversized.

### P2.5 Dashboard uses a decorative gradient bar

Evidence:

- `frontend/app/(app)/dashboard/page.tsx:581` uses `bg-gradient-to-b from-ink-12 to-ink-10` for today's bar.

Impact: It is minor, but gradients are not part of the sober internal-system language. State should be conveyed with tokenized color, label, and accessible context.

Recommendation: replace with a semantic token or subtle outline/state marker.

### P2.6 Configuracoes uses raw integration brand hexes

Evidence:

- `frontend/app/(app)/configuracoes/page.tsx:1300`
- `frontend/app/(app)/configuracoes/page.tsx:1333`
- `frontend/app/(app)/configuracoes/page.tsx:1411`
- `frontend/app/(app)/configuracoes/page.tsx:1450`
- `frontend/app/(app)/configuracoes/page.tsx:1463`
- `frontend/app/(app)/configuracoes/page.tsx:1476`

Impact: Brand colors can be acceptable, but raw hexes inside page code bypass the token system and make dark-mode/accessibility theming harder.

Recommendation: move these to integration metadata or semantic integration tokens with foreground contrast rules.

### P2.7 DataTable ARIA should be reviewed before it becomes universal

Evidence:

- `frontend/components/primitives/DataTable.tsx:74` uses `role="table"`.
- `frontend/components/primitives/DataTable.tsx:93` through `frontend/components/primitives/DataTable.tsx:101` render an entire row as a `Link` with `role="row"`.

Impact: The component is pragmatic and useful, but clickable rows plus ARIA table roles can create unexpected assistive-technology behavior. If this becomes the universal table primitive, it deserves manual keyboard/screen-reader testing.

Recommendation: either use a native table for desktop or document/test the ARIA pattern explicitly, including row links and row actions.

### P2.8 Form save behavior is inconsistent

Evidence:

- `frontend/app/(app)/clientes/[id]/page.tsx` uses blur-based updates.
- `frontend/app/(app)/configuracoes/page.tsx` mixes many settings workflows.
- `frontend/app/(app)/os/novo/page.tsx` has submit-only creation.

Impact: Blur-save, explicit save, and modal-save can all be valid, but users need consistent pending/saved/error feedback by workflow type.

Recommendation: define three patterns: create page, edit detail page, and settings page. For settings, prefer explicit save state or a contextual save bar; for detail blur-save, show "saving/saved/error" near the field group.

## P3 Findings

### P3.1 PRODUCT.md and DESIGN.md are missing

Evidence: the Impeccable context loader reported no `PRODUCT.md` or `DESIGN.md` in the project root.

Impact: Future audits and rewrites will depend on inferred product context from AGENTS.md and code. That is workable, but not as durable.

Recommendation: add a short `PRODUCT.md` for Mecaniko's users, workflows, and constraints, plus a `DESIGN.md` for internal UI principles, tokens, and migration rules.

### P3.2 PageShell is underused

Evidence: primitive usage scan found `PageShell` only five times across thirteen internal routes.

Impact: Page headers, widths, action bars, and responsive gutters will keep drifting until all internal pages share one shell.

Recommendation: make `PageShell` mandatory for internal pages except special full-height surfaces like Chat.

### P3.3 Some skeletons and loading states are still page-local

Evidence: `Clientes` still has hand-rolled mobile skeleton sizing, while newer pages use `Skeleton` and `SkeletonList`.

Impact: Low risk, but visible polish drifts quickly in loading states.

Recommendation: finish migration to shared skeleton primitives.

## Page-by-Page Notes

| Page | Status | Rewrite guidance |
| --- | --- | --- |
| `dashboard` | Good foundation | Remove hero-like `dash-brief`, make command strip more operational, reduce decorative chart styling. |
| `os` | Strong | Keep `DataTable`, `Segmented`, `SearchInput`, and `StatusDot`; use as reference for list pages. |
| `os/novo` | Needs rewrite | Highest-priority form migration to shared field/mask/error primitives. |
| `os/[id]` | Good but dense | Fix utility typo, continue consolidating card/action patterns, review discount field presentation. |
| `clientes` | Good | Keep current table/modal pattern and shared skeleton treatment. |
| `clientes/[id]` | Good | Keep field-level pending/saved/error feedback for blur-save. |
| `agenda` | Improved | Keep `ScheduleGrid`; browser-test dense overlaps, mobile day switching, and keyboard labels once the local Next runtime responds. |
| `caixa` | Good list, one mobile flaw | Fix destructive mobile action and consider `MetricCard` for financial summary. |
| `estoque` | Mixed | Migrate desktop table to `DataTable`; preserve `StockAdjuster`. |
| `notas` | Good | Keep the fiscal setup callout and DataTable style. |
| `pedidos` | Good | Card-only workflow is reasonable; keep touch-friendly actions. |
| `chat` | Needs layout hardening | Replace fixed viewport calc with app-shell-aware full-height layout. |
| `configuracoes` | Needs extraction | Split module, normalize save/error/loading states, tokenized integration colors. |

## Remaining Release Gate Order

1. Verification gate: make `npm run build`, `npx tsc --noEmit`, `npm run test -- --run`, and `bash scripts/lint-design.sh` reliable in the local or CI runner.
2. Browser QA: test Dashboard, OS list/detail/create, Clientes list/detail, Agenda dense overlaps, Caixa mobile actions, Estoque, Notas, Pedidos, Chat, and Configurações after the Next runtime responds with HTML.
3. Accessibility QA: manually verify keyboard navigation and screen-reader behavior for `DataTable` row links/actions and `ScheduleGrid` appointment blocks.
4. Regression pass: rerun Impeccable audit after the verification gate is healthy.

## Suggested Impeccable Commands

- `impeccable harden` for the remaining build/runtime verification gate.
- `impeccable audit` after browser QA is unblocked.
- `impeccable polish` only after the audit rerun finds visual or interaction drift.

## Verification Performed

- Internal route inventory: 13 `page.tsx` routes under `frontend/app/(app)`.
- Total audited route code: 7,245 lines across internal page files.
- Design lint: `cd frontend && bash scripts/lint-design.sh` passed earlier in the branch; the latest local rerun still needs to be completed after the final Agenda/DataTable documentation patch.
- Source scan: no native confirm/prompt/alert usage found in audited app/components code.
- Build/type check: attempted, but did not complete within the audit window.
