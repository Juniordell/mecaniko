# Mecaniko Design/UI/UX Rewrite Report

**Date:** 2026-05-16  
**Branch:** `codex/design-ux-audit-2026-05-16`  
**Scope:** marketing site, auth flows, app shell, all authenticated screens, primitives, design tokens, and rewrite migration plan.

## Executive Summary

Mecaniko should not be rewritten from a blank canvas. The current product already has a strong foundation: warm paper surfaces, a restrained ink scale, app primitives, loading/empty states, role-aware navigation, confirmation/toast providers, and a CI design lint that passed during this audit.

The rewrite should be a **systematic UI migration**: keep the product behavior stable, preserve the existing routes and SWR data layer, and replace page-level ad hoc UI with a smaller set of governed patterns. The goal is not "prettier screens"; it is a calmer, faster, more reliable operating system for Brazilian repair shops.

Top conclusion:

1. **The app has design-system intent but weak design-system enforcement.** Pages like Configuracoes, OS detail, Estoque, Caixa, Agenda, and the landing still hand-roll forms, grids, buttons, cards, status dots, and inline styles.
2. **The highest-value rewrite starts with OS workflow and OS detail.** These are the revenue core. Dashboard and Agenda come next; Configuracoes should be split after the high-frequency flows.
3. **Modern product design in 2026 is not decorative.** The strongest benchmark products are converging on semantic tokens, accessible primitive components, compact-but-readable density, clear status systems, keyboard/focus correctness, and transparent data displays.
4. **Do not add a component library.** The local frontend rules explicitly say Tailwind only. Build missing primitives here instead: `DataTable`, `PageShell`, `Toolbar`, `MetricCard`, `FilterBar`, `FieldGrid`, `ActionBar`, and `StatusDot`.

## External Research

These are the standards and product patterns I would use as the north star for the rewrite.

### Big Tech Design Systems

- [Microsoft Fluent 2 design tokens](https://fluent2.microsoft.design/design-tokens): tokens are a shared language for color, typography, spacing, elevation, and theming. Mecaniko already has tokens, but the token governance needs tightening.
- [Atlassian design tokens](https://atlassian.design/foundations/tokens/design-tokens/): tokens should be semantic, not value-based. Use names that explain function, like `color.text.subtle`, `surface.raised`, `border.danger`, not just `ink-7`.
- [Atlassian accessibility](https://www.atlassian.com/accessibility): accessibility is built into design and engineering guardrails, with automated checks and shared backlogs. Mecaniko's design lint is a good start, but needs semantic/a11y checks beyond Tailwind escapes.
- [Shopify Polaris accessibility](https://polaris-react.shopify.com/foundations/accessibility): reusable components are the route to consistency and accessibility. This maps directly to Mecaniko's primitives strategy.
- [Apple UI Design Tips](https://developer.apple.com/design/tips/) and [Apple Typography](https://developer.apple.com/design/human-interface-guidelines/typography): prioritize clarity, hit targets, hierarchy, and layouts that survive larger text sizes.
- [Material responsive UI](https://m1.material.io/layout/responsive-ui.html), [Material accessibility](https://m1.material.io/usability/accessibility.html), and [Android touch targets](https://support.google.com/accessibility/android/answer/7101858): responsive grids, clear color/contrast, and touch targets should be designed into the layout, not patched later.
- [WCAG 2.2](https://www.w3.org/TR/WCAG22/): use WCAG 2.2 AA as the baseline, especially focus visibility, target size, consistent help, labels, error state, and non-color status meaning.

### Startup / Modern SaaS Patterns

- [Linear design refresh](https://linear.app/now/behind-the-latest-design-refresh): the direction is calmer interfaces, smaller icons, muted inactive states, more measured spacing, and design-system alignment. That is highly relevant to Mecaniko's operations-heavy screens.
- [Vercel Geist](https://vercel.com/geist/stack): high-contrast neutrals, developer-grade typography, consistent grid and component foundations. Useful as a quality bar, not as a visual palette to copy.
- [Radix accessibility](https://www.radix-ui.com/primitives/docs/overview/accessibility) and [Base UI accessibility](https://base-ui.com/react/overview/accessibility): modern React UI quality is increasingly built from accessible primitives that own focus, keyboard, labels, roles, and dismissal behavior.
- 2025/2026 enterprise UX and dashboard trend research consistently emphasizes clear IA, AI/data transparency, customizable/role-aware dashboards, source visibility for metrics, and productivity over ornament. I treat trend posts as weaker evidence than official design systems, but they point in the same direction.

## Product Design Direction

Mecaniko is not a marketing SaaS dashboard. It is a shop-floor operating system for owners, receptionists, mechanics, and managers. The design should feel:

- **Calm under pressure:** no dramatic gradients, no visual noise, no decorative animation competing with urgent repair work.
- **Dense but readable:** more Linear/Shopify Admin than landing-page SaaS.
- **Mobile-first for real work:** touch targets and single-handed actions matter more than desktop novelty.
- **Brazilian and operational:** CPF/CNPJ, CEP, placa, Pix, WhatsApp, NFS-e, and local date/currency formatting should feel native.
- **Trustworthy:** every chart and status should make the source and next action obvious.

Recommended style: **warm industrial admin**. Keep the warm paper + ink identity, but use more white/surface contrast, disciplined semantic colors, and fewer beige-only blocks so the app does not become visually one-note.

## Current Strengths

- Strong design token foundation in `frontend/app/globals.css` and `frontend/tailwind.config.ts`.
- Primitives exist and are documented in `frontend/components/primitives/README.md`.
- `Button`, `Modal`, `Confirm`, `Toast`, `FormField`, `Spinner`, `Skeleton*`, and `EmptyState` already exist.
- CI design lint passed: `bash scripts/lint-design.sh`.
- Bottom nav is role-aware and mobile-first.
- Agenda, Estoque, Pedidos, Caixa, Notas, Dashboard, and OS detail have already adopted at least some modern primitives.
- The app shell has health status, command search, notification bell, keyboard help, and tenant/workspace switching.

## Highest Risks

### P0 — Token Governance Drift

There is a real mismatch between token sources:

- `frontend/app/globals.css:17-18` sets `--ink-7: #5F6470` and `--ink-6: #8A9099`.
- `frontend/tailwind.config.ts:20-21` sets `ink-7: #5F6470` but `ink-6: #9AA0A6`.
- `frontend/components/primitives/README.md:29-30` still documents old `ink-7 #6B7280` and `ink-6 #9AA0A6`.

Fix this before a rewrite. Otherwise design review, Tailwind classes, CSS variables, and documentation will disagree.

### P0 — Rewrite Must Preserve App Behavior

Do not combine design rewrite with API behavior changes. Routes, SWR keys, auth localStorage keys, multi-tenant behavior, and data mutations must stay stable. The rewrite needs visual and interaction changes behind the same behavioral contracts.

### P1 — Primitive Bypass Is the Main Design Debt

The primitives README says "Use these. Don't reinvent them." But high-volume screens still do.

Examples:

- Configuracoes defines its own `INPUT`, `LABEL`, and repeated form structures at `frontend/app/(app)/configuracoes/page.tsx:55-58`.
- OS detail defines a local `Card` and `inputCls` at `frontend/app/(app)/os/[id]/page.tsx:42-50`.
- Caixa and Estoque forms hand-roll input/button layouts at `frontend/app/(app)/caixa/page.tsx:218-270` and `frontend/app/(app)/estoque/page.tsx:440-545`.
- Landing hero is heavily inline-styled at `frontend/components/landing/Hero.tsx:93-141`.

Rewrite rule: a page should compose primitives and screen-specific content, not create a new private design system.

### P1 — Forms Need a Unified System

There are many visible labels, which is good, but the implementation is inconsistent.

- Login error uses plain `.field__error` without `role="alert"` at `frontend/app/login/page.tsx:69`.
- Cadastro error uses `text-xs text-red`, outside the field/error primitive at `frontend/app/cadastro/page.tsx:83`.
- Configuracoes has dozens of repeated raw labels/inputs.
- OS detail item forms use placeholder-first fields at `frontend/app/(app)/os/[id]/page.tsx:414-447` and `486-515`.

Rewrite rule: all forms use `FormField`, `input/select/textarea` classes, inline field errors, correct `inputMode`, `autoComplete`, and mobile keyboard behavior.

### P1 — Desktop Layout Leaves Operational Space Unused

OS detail is constrained to `max-w-2xl` at `frontend/app/(app)/os/[id]/page.tsx:239`, even on desktop. This makes the most important workflow feel like a mobile page placed inside a desktop app.

Rewrite direction: desktop OS detail should be a two-column operational workspace:

- left: vehicle/client, items, photos, history
- right: sticky status/action/payment/documents panel

Mobile can keep the current single-column flow.

### P1 — Charts and Metrics Need Trust Details

Dashboard is useful, but modern dashboard UX needs source clarity and drill-down.

- KPI colors use raw hex values in JS objects at `frontend/app/(app)/dashboard/page.tsx:178-204`.
- Pipeline uses color-only dots at `frontend/app/(app)/dashboard/page.tsx:328-340`.
- Bar chart has an `aria-label`, but no data table fallback or source explanation at `frontend/app/(app)/dashboard/page.tsx:502-532`.

Rewrite direction: every metric card should answer:

- What is this?
- Compared to what?
- Where did the number come from?
- What can I do next?

### P1 — App Shell Is Good, But Icon/Interaction Governance Is Fragmented

`frontend/app/(app)/layout.tsx` has healthy structure, but inline styles and local SVGs still appear in topbar actions. Sidebar and BottomNav duplicate icon definitions. This is manageable now, but a rewrite should move repeated icon/action patterns into stable primitives.

## Screen-by-Screen Audit

### Landing

Current status: improved B2B funnel, but still too inline and still carries trust-sensitive claims.

Strengths:

- Clear section order in `frontend/app/page.tsx:15-34`.
- Founder urgency, trust strip, video teaser, comparison section, pricing, FAQ, structured data.
- Motion respects `prefers-reduced-motion` in the hero count-up.

Gaps:

- Many inline styles in `frontend/components/landing/Hero.tsx:93-141`.
- `FOUNDER_REMAINING` is hardcoded with TODO at `frontend/components/landing/Hero.tsx:8-9`.
- Claims like "30 horas por mês" and "Onboarding em 8 minutos" should be marked as verified, measured, or softer copy.

Rewrite:

- Keep the funnel.
- Convert landing visual blocks to reusable landing primitives.
- Keep real product preview, but avoid fake metrics unless labeled as example.

### Auth

Strengths:

- Clean split layout via `AuthPanel`.
- Email/password autocomplete mostly correct.

Gaps:

- Login error lacks `role="alert"` at `frontend/app/login/page.tsx:69`.
- Cadastro error bypasses `field__error` at `frontend/app/cadastro/page.tsx:83`.
- No password visibility toggle.
- No "show requirements" strength feedback beyond hint.

Rewrite:

- Use `AuthForm` primitive.
- Add password reveal button with accessible label.
- Use consistent alert and loading state.

### App Shell / Navigation

Strengths:

- Sidebar, BottomNav, CommandSearch, Notifications, KeyboardHelp, health chip.
- Role-aware mobile nav.
- Safe-area padding is already included at `frontend/app/(app)/layout.tsx:172`.

Gaps:

- Inline topbar layout at `frontend/app/(app)/layout.tsx:124-158`.
- Sidebar and BottomNav have duplicated hand-coded SVG icons.
- Desktop topbar primary action may compete with page-specific CTAs.

Rewrite:

- Create `AppShell`, `Topbar`, `PageTitle`, `HeaderActions`, and `IconButton` primitives.
- Keep one icon registry.

### Workflow / OS List

Strengths:

- Good operational identity: board/list toggle, metrics, search, drawer preview.
- Search has aria-label at `frontend/app/(app)/os/page.tsx:136-142`.
- Priority dot in list has an aria-label at `frontend/app/(app)/os/page.tsx:248-251`.

Gaps:

- Empty state is still raw `.empty` at `frontend/app/(app)/os/page.tsx:181-182`.
- Desktop list uses inline grid templates at `frontend/app/(app)/os/page.tsx:187-207`.
- Local search and global CommandSearch overlap in purpose.

Rewrite:

- Keep board/list modes.
- Add `FilterBar`, `DataTable`, `StatusDot`, and `WorkflowColumn` primitives.
- Clarify local search as "Filtrar esta tela" or remove duplicate if CommandSearch can filter in place.

### OS Detail

Current status: most important rewrite candidate.

Strengths:

- Contains all critical workflow actions.
- Uses Confirm and Toast for destructive/status flows.
- Vehicle history, discount, item editing, Pix, documents, reminders, media are all present.

Gaps:

- Desktop max width is too narrow at `frontend/app/(app)/os/[id]/page.tsx:239`.
- Local `Card` and `inputCls` fork the system at `frontend/app/(app)/os/[id]/page.tsx:42-50`.
- Item forms use placeholder-first inputs without `FormField`.
- Multiple primary-looking full-width actions use hand-rolled styles at `frontend/app/(app)/os/[id]/page.tsx:627-724`.
- Empty items state is raw text at `frontend/app/(app)/os/[id]/page.tsx:398-406`.
- Best-effort vehicle history catch is silent at `frontend/app/(app)/os/[id]/page.tsx:130`; it may be acceptable, but should be an intentional documented exception.

Rewrite:

- Build `OSWorkspace`: two-column desktop, single-column mobile.
- Sticky right action rail with one current primary action.
- Convert item editing into `LineItemEditor`.
- Convert documents/payment into `ActionPanel`.

### Dashboard

Strengths:

- Useful KPI set and real backend series.
- Empty states are now primitives.
- Non-admin activity is handled with a visible empty state.

Gaps:

- Raw hex colors in JS KPI config.
- Pipeline and bar chart rely heavily on color and visual length.
- No drill-down links on each KPI.
- No data-source timestamp.

Rewrite:

- Add `MetricCard` with source, delta, sparkline, and click-through.
- Add accessible chart summaries and optional data table.
- Add "last updated" and "period" clarity.

### Agenda

Strengths:

- Strong calendar model.
- Uses Modal, Button, FormField, Confirm, EmptyState.
- Slot buttons have aria labels at `frontend/app/(app)/agenda/page.tsx:373-386`.

Gaps:

- Calendar is heavily inline-styled because there is no calendar primitive.
- Appointment block heights are fixed; dense days may become visually crowded.
- Mobile day picker could be more explicit about Hoje/Amanha.

Rewrite:

- Keep the current model.
- Extract `CalendarGrid`, `CalendarSlot`, `AppointmentBlock`.
- Add conflict/overlap behavior and a "next available" helper.

### Clientes

Strengths:

- List and mobile cards exist.
- Tabs and modal creation are usable.

Gaps:

- New client modal uses `rounded-xl` and raw fields at `frontend/app/(app)/clientes/page.tsx:288-339`.
- Detail page uses inline editable fields and raw input classes.
- Client profile should become a relationship timeline, not just editable fields.

Rewrite:

- Build `CustomerProfile`: vehicle list, OS history, WhatsApp actions, retorno status.
- Use `FormField` and modal primitives for add/edit.

### Chat

Strengths:

- Split inbox/thread model is right.
- Mobile hides inbox when a thread is active.

Gaps:

- Empty/loading states are raw text at `frontend/app/(app)/chat/page.tsx:45-60`.
- Chat height is hard-coded with `calc(100vh-52px)` at `frontend/app/(app)/chat/page.tsx:26`.
- Search lacks a visible label, though placeholder is clear.

Rewrite:

- Use `EmptyState`, `Skeleton`, `ThreadHeader`, `MessageComposer`.
- Add offline/send-failed states clearly.

### Pedidos

Strengths:

- Clear status cards, touch-friendly row actions, toasts.
- Good operational tab split.

Gaps:

- Status dot uses raw color from JS at `frontend/app/(app)/pedidos/page.tsx:176-179`.
- Status badge classes are page-local.
- No bulk or supplier grouping.

Rewrite:

- Add `StatusBadge` extension for pedido statuses.
- Group by supplier or urgency when volume grows.

### Estoque

Strengths:

- Excellent mobile quantity controls at `frontend/app/(app)/estoque/page.tsx:314-368`.
- Empty states and Confirm are in place.

Gaps:

- Filter row uses inline style and chip-select hybrid at `frontend/app/(app)/estoque/page.tsx:110-130`.
- Desktop controls are 26px and dense at `frontend/app/(app)/estoque/page.tsx:245-274`; acceptable on desktop, but should be governed by a table-action primitive.
- Form uses raw inputs and placeholders at `frontend/app/(app)/estoque/page.tsx:440-545`.

Rewrite:

- Build `InventoryTable`, `InventoryCard`, and `StockAdjuster`.
- Add searchable part catalog UX if inventory grows.

### Caixa

Strengths:

- KPI strip gives immediate money picture.
- Confirm and EmptyState are used.

Gaps:

- Form errors lack `role="alert"` at `frontend/app/(app)/caixa/page.tsx:253`.
- List has no mobile card alternative; current `.list` may overflow on small screens.
- New expense form is raw fields, not `FormField`.

Rewrite:

- Add mobile expense cards.
- Use `MoneyInput`, category select, and inline field errors.

### Notas

Strengths:

- Simple and focused.
- Good touch sizing on document buttons at `frontend/app/(app)/notas/page.tsx:113-129` and `159-175`.

Gaps:

- Desktop table is inline grid.
- NFS-e status needs clearer "stub/not configured/available" states.

Rewrite:

- Use `DataTable`.
- Add fiscal setup callout when NFS-e provider is missing.

### Configuracoes

Current status: functional but too large.

Strengths:

- Covers workshop, fiscal, team, suppliers, integrations, account, activity.
- Uses Confirm, Modal, Toast, Skeletons, EmptyState in places.

Gaps:

- File is 2,581 lines.
- Raw `INPUT`, repeated labels, repeated form rows.
- Several tabs mix settings, operational admin, and integration diagnostics.
- Token and docs mismatch mentioned above makes this area risky.

Rewrite:

- Split by tab into modules.
- Replace shared constants with `FormField`, `FieldGrid`, `SettingsSection`, `SettingsCard`.
- Make integration cards consistent: status, last check, next action, docs link.

### Public Approval

Needs a dedicated pass because it is customer-facing. It should feel simpler than the back office, with one primary decision path, clear price, photos/items, trust/privacy copy, and WhatsApp-friendly mobile layout.

## Rewrite Architecture

### Foundation Primitives To Add

Do this before rewriting screens:

- `PageShell`: title, subtitle, actions, content width, sticky mobile action support.
- `Toolbar`: search, filters, segmented controls, sync status.
- `DataTable`: desktop table with responsive card fallback.
- `MetricCard`: value, delta, sparkline, source, click-through.
- `StatusDot` and expanded `StatusBadge`: color + label + aria semantics.
- `FieldGrid`: responsive form grid with consistent gaps.
- `SettingsSection`: title/sub/action container for Configuracoes.
- `ActionPanel`: sticky action rail for OS detail and payment/document flows.
- `MoneyInput`, `PhoneInput`, `PlateInput`, `CnpjInput`, `CepInput`: keep Brazilian data entry consistent.

### Migration Phases

#### Phase 0 — Safety Rails

- Freeze route URLs and SWR keys.
- Fix token mismatch across globals, Tailwind, and primitives README.
- Add visual baseline screenshots for landing, login, OS list, OS detail, dashboard, agenda, estoque, caixa, configuracoes.
- Add Playwright smoke tests for login, create OS, edit item, send approval disabled/enabled path, stock adjustment, expense create/delete.
- Keep `scripts/lint-design.sh` passing.

#### Phase 1 — Design System Hardening

- Add missing primitives.
- Convert auth forms and shared form patterns.
- Replace page-local buttons/cards/inputs in the highest traffic screens.
- Extend lint to catch local `const INPUT`, local `inputCls`, raw `rounded-xl` in app pages, and raw status hexes outside token files.

#### Phase 2 — Revenue Workflow Rewrite

- OS list and OS detail.
- Customer detail.
- Public approval page.
- Keep functionality identical; change layout and interaction polish.

#### Phase 3 — Daily Operations

- Agenda, Estoque, Pedidos, Chat.
- Add mobile-specific empty/loading/error patterns.
- Extract calendar and inventory controls.

#### Phase 4 — Money / Admin

- Dashboard, Caixa, Notas, Configuracoes.
- Add source clarity, auditability, and admin modularity.

#### Phase 5 — Landing / Conversion

- Resolve truth-sensitive claims.
- Convert inline landing blocks to landing primitives.
- Add real product media and verified case study assets.

## Acceptance Criteria

No rewrite work should merge unless:

- Design lint passes.
- Existing route behavior and auth behavior are unchanged.
- No new `window.confirm`, `window.prompt`, or silent catches.
- All new forms use visible labels, inline errors, and correct mobile keyboard hints.
- Mobile tap targets are at least 44px for primary/action controls.
- Every icon-only button has an accessible label.
- Every chart has a text summary or accessible data fallback.
- Every status using color also has text or an accessible label.
- The page works at 375px, 768px, 1024px, and 1440px widths.
- Critical flows have tests or documented manual verification.

## Do Not Do

- Do not add shadcn, MUI, or another component library.
- Do not rewrite backend behavior as part of UI work.
- Do not introduce a dark-mode project now.
- Do not chase glassmorphism, decorative gradients, or oversized SaaS hero cards in the app.
- Do not make Configuracoes the first rewrite target; it is large, but not the revenue-critical path.

## Recommended First Sprint

1. Fix token mismatch and primitives README.
2. Add `PageShell`, `Toolbar`, `DataTable`, `MetricCard`, `FieldGrid`, `ActionPanel`.
3. Rewrite OS detail layout around a desktop two-column workspace and mobile single-column flow.
4. Convert OS detail item editor to `FormField` + `LineItemEditor`.
5. Replace OS list empty state and desktop list grid with `DataTable`.
6. Add visual smoke screenshots and run `bash scripts/lint-design.sh`.

This sprint gives the biggest perceived-quality lift without risking the entire app.

## Verification Notes

- Ran `bash scripts/lint-design.sh`: passed.
- Confirmed branch: `codex/design-ux-audit-2026-05-16`.
- Attempted to start the local app for visual browsing. The local Python/FastAPI import path stalled on dependency imports, and Next dev also did not finish listening on port 3000 within the audit window. I therefore based this report on source inspection, prior audit files, design lint, route inventory, and current external research. Before implementation, add screenshot baselines once the local dev startup issue is resolved.
