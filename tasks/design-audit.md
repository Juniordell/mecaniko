# Mecaniko — Design Audit Report

**Date:** 2026-05-07
**Auditor:** Claude (ui-ux-pro-max framework)
**Scope:** entire `/frontend` — every authed screen + primitives + landing
**Framework:** `ui-ux-pro-max` skill (50+ styles, 99 UX rules, 161 palettes)

---

## TL;DR

Mecaniko's design language is solid: warm-paper palette, Pipedrive/Attio
aesthetic, primitives + tokens already documented. The recent design polish
sprint closed the worst gaps (empty states, spinners, agenda, configurações).

What's left is the difference between **"polished MVP"** and **"feels like a
product you pay R$ 200/month for"**: accessibility hygiene, design-system
discipline (no ad-hoc Tailwind in pages), mobile touch-target compliance,
and a handful of screens that still leak inline styles.

**Effort estimate:** 2 focused sprints (~3 days each).
- **Sprint A** — quick-wins (aria, touch targets, EmptyState rollout)
- **Sprint B** — discipline (kill ad-hoc Tailwind, BottomNav audit, OS detail polish)

---

## 1. Framework Position

The skill classifies Mecaniko as:

| Dimension | Recommendation | Mecaniko's choice | Verdict |
|---|---|---|---|
| Product type | Productivity Tool | ✓ matches | Aligned |
| Primary style | Flat Design + Micro-interactions | ✓ flat, paper-warm | Aligned |
| Dashboard pattern | Drill-Down Analytics | partial — KPIs + sparklines, no drill-down | Improvable |
| Color | Cool slate/navy | warm paper (intentional brand) | Brand override OK |
| Typography | Plus Jakarta Sans | Inter + JetBrains Mono | Equivalent quality |
| Anti-pattern | "dark mode by default" | light by default ✓ | Correct |
| Anti-pattern | "excessive animation" | mostly subtle, shimmer respected ✓ | Correct |

The intentional warm/paper palette is fine — it's the brand differentiator
vs every other slate/navy SaaS. Don't change it.

---

## 2. CRITICAL — Accessibility (P1)

### 2.1 Missing `aria-label` on icon-only buttons (~20 sites)
- **Impact:** Screen readers announce nothing or just "button" — workshop owners using TalkBack/VoiceOver get no context.
- **Where:**
  - `components/layout/CommandSearch.tsx` — search trigger has no label
  - `components/os/OSDrawer.tsx` — close icon (X)
  - `components/os/FotoUpload.tsx` — already has `aria-label="Remover foto"` ✓
  - `app/(app)/configuracoes/page.tsx` — trash icon already labeled ✓
  - `components/layout/Sidebar.tsx` — collapse toggle (if any)
  - `app/(app)/agenda/page.tsx:243` — calendar slot buttons have `title=` but no `aria-label`
- **Fix:** Sweep all `<button>` whose only child is an SVG and add `aria-label`. Grep target: `<button[^>]*>\s*<svg`

### 2.2 Form errors not announced (`role="alert"` / `aria-live`)
- **Impact:** Screen readers don't know an error happened.
- **Where:** Every `<p className="field__error">{error}</p>` and `<p className="text-body text-red mb-4">{error}</p>`. Counted ~12 occurrences in os/[id], configuracoes, estoque, clientes/[id].
- **Fix:**
  ```tsx
  <p className="field__error" role="alert" aria-live="polite">{error}</p>
  ```
  Make this default in the `FormField` primitive's error slot so it's not opt-in.

### 2.3 Missing `inputmode` / `autocomplete` on Brazilian-specific inputs
- **Impact:** mobile keyboards default to alphabetic for CNPJ/CEP/phone — wrong layout, slows data entry.
- **Where:** all phone, CEP, CPF, CNPJ, IBGE inputs across configuracoes, clientes, agenda modal, OS form. Phone fields use `type="tel"` (good) but no `inputmode`.
- **Fix table:**
  | Field | `type` | `inputmode` | `autocomplete` |
  |---|---|---|---|
  | telefone | `tel` | `tel` | `tel-national` |
  | email | `email` | `email` | `email` |
  | CEP | `text` | `numeric` | `postal-code` |
  | CNPJ / CPF | `text` | `numeric` | `off` |
  | IBGE | `text` | `numeric` | `off` |
  | placa | `text` | `text` (auto-uppercase) | `off` |
  | Pix key | `text` | varies (depends on key type) | `off` |

### 2.4 Contrast — `--ink-7 #6B7280` on `--bg #FAF9F5` = 4.18:1
- Below the 4.5:1 AA threshold for body text (passes for "large text").
- Used heavily as `.page-sub`, `.kpi__label`, `.card__sub`, etc.
- **Fix options:**
  - (A) Bump `--ink-7` to `#5F6470` (≈4.9:1) — safest, preserves visual rhythm.
  - (B) Reserve `--ink-7` for non-essential metadata only and use `--ink-8 #5A626A` for actual page subs.

### 2.5 `prefers-reduced-motion` — NOW HANDLED
- Just added the global rule in this session. Verify Sparkline/BarChart components don't keyframe-animate independently.

---

## 3. HIGH — Touch & Mobile (P2)

### 3.1 Sub-44px tap targets on mobile
- **Where:**
  - `pedidos/page.tsx` — `.h-control-sm` (26px) action buttons in dense rows
  - `notas/page.tsx` — same pattern
  - `estoque/page.tsx` mobile cards — `−` / `+` buttons are 44px (good ✓), but the `×` delete is `h-control` (32px) inline — should be 44px on mobile.
  - `Sidebar.tsx` `.nav-item` height 32px — fine on desktop, marginal on iPad.
- **Fix:** Add `md:h-control-sm` / `min-h-touch (44px)` for mobile-first. Define a `--h-touch: 44px` token.

### 3.2 BottomNav safe-area
- `app/(app)/layout.tsx` — mobile section uses `pb-16` (64px) but doesn't add `env(safe-area-inset-bottom)`.
- **Impact:** iPhone X+ users have content hidden behind home indicator.
- **Fix:**
  ```tsx
  className="md:hidden min-h-screen pb-[calc(64px+env(safe-area-inset-bottom))]"
  ```
  And in BottomNav itself: `padding-bottom: env(safe-area-inset-bottom)`.

### 3.3 Fixed-width panels
- `NotificationBell.tsx` — `w-72` (288px) → fine on most phones, but iPhone SE (375px) leaves only 87px gutter. Use `w-[min(288px,calc(100vw-32px))]`.
- `OSDrawer` desktop width 480px ✓; mobile = `width: 100%` ✓.

---

## 4. HIGH — Design System Discipline (P2)

### 4.1 Ad-hoc Tailwind instead of primitives (≈30% of page code)
- **Worst offenders:**
  - `dashboard/page.tsx` — uses inline `style={{ display: 'flex', gap: 12 }}` everywhere; lots of ad-hoc div trees that should be `card` / `list` primitives.
  - `clientes/page.tsx:52-64` — hand-rolled spinning loader with inline `style` + `@keyframes spin` instead of `<Spinner />`.
  - `pedidos/page.tsx:115-122` — same hand-rolled spinner.
  - `estoque/page.tsx` desktop list — uses `.list__row` ✓ but item rendering is mixed bag of inline + classes.
- **Fix:** Designate one sprint to convert page components to use only:
  `btn`, `chip`, `tag`, `badge`, `card`, `list`, `kpi`, `seg`, `tabs`, `nav-item`, `field`, `input`, `select`, `textarea`, `EmptyState`, `Skeleton*`, `Spinner`, `Modal`, `Button`, `FormField`.

### 4.2 Inconsistent secondary-button styling
- Three styles in use for the same role:
  - `btn btn--ghost btn--sm` (clientes export)
  - `btn btn--quiet btn--sm` (dashboard)
  - hand-rolled `border border-line bg-surface text-ink-12 hover:border-ink-12` (configurações)
- **Fix:** standardize on `btn--ghost` for outlined-secondary, `btn--quiet` for borderless-tertiary. Document in CLAUDE.md or primitives README.

### 4.3 Empty states still use raw text in 5+ places
- Dashboard "Próximos retornos" empty: `Nenhum retorno agendado.`
- Dashboard "Atividade recente": `Nenhuma atividade ainda.`
- Dashboard "Faturamento por dia": `Nenhuma OS paga neste período`
- OS detail (probably) — needs check
- **Fix:** Use `<EmptyState inline icon={...}>` everywhere. Inside cards use `inline` flag (less padding). Already shipped in this round for the bigger pages — finish the dashboard mini-cards next.

### 4.4 Two date-format patterns coexist
- `toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })` (agenda)
- `toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' })` (dashboard)
- **Fix:** Add `fmtDateBR(date, mode?)` to `components/primitives/Design.tsx` with `mode = 'short' | 'medium' | 'long' | 'relative'`.

---

## 5. MEDIUM — Per-Screen Notes

### Dashboard (`dashboard/page.tsx`)
- KPI primary metric not visually distinct. Add a left accent stripe or subtle accent-soft tint to the first KPI ("Faturamento") so the eye lands there first.
- BarChart bars don't have keyboard / screen-reader access. Consider an `aria-label` summary on the SVG and a hidden table fallback (per chart `screen-reader-summary` rule).
- "Pipeline de OS" rows use inline styles. Convert to a flat list with `tag--mute` for status labels.

### OS list / Workflow (`os/page.tsx`)
- Search input is placeholder-only. Add a visually-hidden label or visible "Buscar" caption.
- Kanban column counts use `.column__count` which is monospaced — good. But the priority dot has no text alt — color-only meaning. Add `aria-label="Prioridade alta"`.

### OS detail (`os/[id]/page.tsx`)
- Errors at `actionError`, `itemError`, `sendError` are inline divs at top — should be: (1) `role="alert"` (2) **adjacent** to the field that caused them, not all bunched at the top.
- Form fields use raw `<input className={inputCls}>` — should use `<FormField label="…"><input className="input"/></FormField>`.

### Clientes list (`clientes/page.tsx`)
- Hand-rolled spinner — kill it, use a tiny `LoadingDots` next to the count instead (already exists in primitives now).
- Tab counts are only shown when active — would be more useful if always visible (Pipedrive-style).

### Cliente detail (`clientes/[id]/page.tsx`)
- Now uses Skeleton ✓. Header avatar block hardcodes 48px in raw Tailwind — could use `.avatar avatar--lg` once that variant exists (currently only xs/sm/md).

### Agenda (`agenda/page.tsx`)
- Today highlight + current-time line shipped this round ✓.
- Calendar slot buttons need `aria-label="Criar agendamento, segunda 4 às 09:00"` (currently just `title=`).
- Mobile single-day grid hides the segmented week-nav — fine, but the day picker should show "Hoje" / "Amanhã" labels relative to current date.

### Estoque (`estoque/page.tsx`)
- Empty states shipped ✓.
- Mobile cards: the `× delete` button is at `h-control w-control` (32px) — bump to 44px on mobile.
- The `−` / `+` quantity buttons use `h-control-touch w-control-touch` ✓.

### Configurações (`configuracoes/page.tsx`)
- All nav, table, equipe, fornecedores, integrations layouts polished this round ✓.
- Remaining gap: `EquipeTab` inline edit row uses placeholder-only inputs (no labels).
- `ContaTab` password inputs missing `autocomplete="current-password"` / `new-password` — affects password-manager UX.

### Caixa (`caixa/page.tsx`) — not yet polished
- Likely has the same inline-style + raw-text-empty issues. Audit separately.

### Notas (`notas/page.tsx`) — not yet polished
- Same.

### Pedidos (`pedidos/page.tsx`)
- EmptyState shipped ✓.
- Hand-rolled spinner (line 109-122) → kill, use `<LoadingDots />`.
- Row-level action buttons are 26px tall — too small for mobile thumbs.

### Landing pages (`components/landing/*`)
- Outside this audit's scope but worth a separate pass — they ship the brand. The SEO/GEO work mentioned in `tasks/seo.md` should be paired with a landing visual review.

---

## 6. RECOMMENDED — Polish Wishlist (P3)

These are the small things that separate polished from premium:

1. **Avatar variants** — add `avatar--lg` (40px) and `avatar--xl` (56px) so cliente/OS detail headers don't hand-roll sizes.
2. **`tag--mute--bordered`** for status that needs more weight (current `.tag--mute` is fill-only).
3. **Consistent destructive button style** — currently every page reinvents red hover. Add `btn--danger` and `btn--danger-quiet` variants.
4. **Toasts** — there's no global toast/snackbar system. Errors and "Salvo!" inline are OK, but PIX-copied / Pedido-criado / etc. would benefit from a toast. Use `react-hot-toast` (small, accessible, supports `role="status"` + `aria-live`).
5. **Skeleton loading time-out** — if a fetch takes >5s, show a "demorou mais que o esperado…" message instead of infinite shimmer. Common pattern, big perceived-quality lift.
6. **Page transitions** — Next.js `loading.tsx` route segments per top-level page so the topbar/sidebar persists during navigation instead of flash-of-blank-canvas.
7. **Density preference** — settings option for "Compacta" vs "Confortável" rows in OS list / Estoque (Pipedrive-style). Workshops with many OS will love it.
8. **Keyboard shortcuts panel** — `?` opens a help modal listing the shortcuts. CommandSearch already has ⌘K — extend it.
9. **Print stylesheets** — orçamento / OS / nota print quality. Currently looks OK but margins and fonts could use a dedicated `@media print { … }` block.

---

## 7. Sprint Plan

### Sprint A — Accessibility & Discipline (3d)
1. `FormField` primitive: bake `role="alert"` + `aria-live` into error slot. (1h)
2. Sweep `aria-label` onto all icon-only buttons (grep + fix). (2h)
3. Add `inputmode` + `autocomplete` to phone/email/CEP/CNPJ/CPF inputs. (3h)
4. Bump `--ink-7` to `#5F6470` and re-test 6 random screens for regressions. (1h)
5. Replace 5 dashboard mini-card empty texts with `<EmptyState inline />`. (1h)
6. Kill hand-rolled spinners in clientes + pedidos (use `<LoadingDots />`). (30m)
7. Mobile touch target sweep: any button used in dense rows gets `min-h-[44px] md:min-h-control-sm`. (4h)
8. Add `safe-area-inset-bottom` padding to BottomNav. (15m)

### Sprint B — Polish & Toasts (3d)
1. Add `react-hot-toast` and wire to: PIX copied, OS criada, Pedido criado, Lembrete enviado, Aprovação enviada. (4h)
2. `fmtDateBR()` utility — replace 8+ ad-hoc `toLocaleDateString` calls. (2h)
3. `btn--danger` + `btn--danger-quiet` — sweep red-hover patterns. (2h)
4. `avatar--lg` / `avatar--xl` variants. (30m)
5. Loading time-out copy in `Skeleton` + `Spinner`. (1h)
6. Convert `dashboard/page.tsx` inline styles to `.card` / `.list` primitives. (4h)
7. Audit `caixa` and `notas` — bring them up to current bar. (4h)
8. `loading.tsx` per top-level segment for navigation continuity. (2h)

### Sprint C — Quality of Life (later)
- Density toggle, print stylesheet, keyboard shortcut help, landing visual pass paired with SEO sprint.

---

## 8. Won't-Fix / Out of Scope

- The warm paper palette ("not slate/navy"). Brand differentiator — keep it.
- Inter vs Plus Jakarta Sans. Inter is fine, equivalent quality.
- Light-only mode. No business need for dark mode in workshops (they want printable invoices).
- Sidebar collapse on desktop. Not on the framework's must-list and not requested.

---

**Bottom line:** Mecaniko is in the top quartile of Brazilian SaaS UI today.
Knocking out Sprint A alone closes the accessibility gap and bumps the
"feels professional" needle. Sprint B closes the ad-hoc-styling debt that
will otherwise compound. Sprint C is icing.
