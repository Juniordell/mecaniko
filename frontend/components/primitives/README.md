# Primitives

Use these. Don't reinvent them.

The audit (Sprints 1–5, May 2026) consolidated the design system from "two parallel forks + inline styles" into one set of primitives. Anything you build that isn't already a primitive should ask "does one of these already do this?" first.

## Available primitives

| Primitive | Use for | Banned alternatives |
|---|---|---|
| `<Button variant size>` | Every CTA | `<button className="bg-ink-12 text-white h-control...">` |
| `<Modal open onClose>` | Confirmation, edit, create flows | `<div className="fixed inset-0 z-50 bg-black/40">` |
| `<FormField label>` | Every form field with a label | `<div className="flex flex-col gap-1.5"><label>...` |
| `<StatusBadge status>` | OS status pills | hand-rolled `<span className="bg-blue-soft text-blue-deep">` |
| `<Avatar name size>` | Cliente/mecânico avatars | hand-rolled `<div className="w-8 h-8 rounded-full">` |
| `<Spinner size>` | Inline loading | hand-rolled `border-2 border-t-accent animate-spin` |
| `<SkeletonList rows cols>` | Page-level loading | hand-rolled shimmer divs |

### Phase 1 primitives (design rewrite 2026-05-16)

Thin wrappers over the existing CSS layer — adopting them changes
structure, not pixels. Build screens by composing these, not by
re-deriving a private design system per page.

| Primitive | File | Use for | Replaces |
|---|---|---|---|
| `<PageShell title actions>` | `Layout` | Authenticated page frame (`.content` + `.page-header`) | `<div className="p-4 md:p-7"><h1 className="text-h1…">` |
| `<Toolbar right>` / `<Segmented>` / `<SearchInput label>` | `Layout` | List/board control bar, view toggles, search | hand-rolled `flex justify-between` toolbars, color-only toggles |
| `<ActionPanel>` | `Layout` | Sticky action rail (OS detail, payment/docs) | inline sticky divs |
| `<DataTable columns rows>` | `DataTable` | Desktop table + mobile card fallback | per-screen inline `gridTemplateColumns` lists |
| `<MetricCard label value delta source href>` | `MetricCard` | Trustworthy KPI (what · vs what · source · next) | raw-hex KPI config objects, color-only deltas |
| `<StatusDot tone>` | `StatusDot` | Status indicator (dot + **text** label) | raw-hex `dot:'#…'`, color-only dots |
| `<FieldGrid cols>` | `Form` | Responsive form grid | `grid grid-cols-1 md:grid-cols-2 gap-4` |
| `<SettingsSection>` / `<SettingsCard>` | `Form` | Configuracoes blocks | repeated `.card` + raw headings |
| `<FormAlert tone>` | `Form` | Announced inline form feedback | `<p className="field__error">` w/o role, `text-xs text-red` |
| `<PasswordInput>` | `Form` | Password field with reveal toggle | `<input type="password">` (no reveal) |
| `<AuthForm title submitLabel>` | `Form` | login / cadastro / reset / esqueci shell | hand-rolled `.auth__card` + raw submit |
| `MoneyInput` `PhoneInput` `PlateInput` `CnpjInput` `CepInput` | `MaskedInputs` | Brazilian data entry | per-field regex masking |

### Redesign 2026-07 primitives

| Primitive | File | Use for | Replaces |
|---|---|---|---|
| `<Icon name size>` | `Icon` | Every non-brand glyph (lucide-backed, curated registry) | per-file inline `<svg>`, `Design.Icon`, `×`/`‹`/`✓` text glyphs |
| `type Tone` | `tone` | Semantic tone props on any stateful primitive | per-component vocab forks (`error`/`amber`/`wait`/`late`…) |
| `<Drawer open onClose title>` | `Drawer` | Right-side panel (OS quick view) | hand-rolled `.drawer` shells without focus trap |
| `<Tabs items value onChange>` + `<TabPanel>` | `Tabs` | Bucket switching with panels | raw `.tabs` button rows (no tablist/keyboard) |
| `<Tag tone>` | `Tag` | Generic labels/pills | raw `className="tag tag--blue"` strings |
| `<Callout tone title live>` | `Callout` | Page/section banner | stretched `.tag` banners, ad-hoc tinted divs |
| `<Menu trigger items>` | `Menu` | Dropdown/row-action menus (Radix) | absolute-div popovers, dead "Mais ações" buttons |
| `<Popover trigger>` | `Popover` | Anchored rich panels (Radix) | hand-rolled `absolute z-50` panels |
| `<Tooltip content>` + `TooltipProvider` | `Tooltip` | Hover/focus hints (Radix) | `title=` attributes (invisible to touch/keyboard) |
| `<Combobox options value onChange>` | `Combobox` | Searchable select (cmdk) | native `<select>`, bespoke MecanicoSelect |
| DataTable v2: `loading error onRetry sortKey/sortDir/onSort pageSize` | `DataTable` | List states + sort + pagination | per-page error divs, full-array renders |
| `useFocusTrap(ref, active)` | `useFocusTrap` | Overlay focus containment (Modal/Drawer only) | overlays that leak Tab to the page |

Tone rules: the canonical union is `neutral | info | success | warn |
danger`. Primitives take subsets via `Extract<Tone, …>` — never invent a
new spelling. `parseBRMoney`, `osStatusLabel`, `fmtBR`, `fmtDateBR` in
`Design` are the only money/date/status-label helpers; page-local
formatter consts are design drift.

`<FormField>` now programmatically associates its label with a single
child control (`htmlFor`/`id`) and wires `aria-describedby` + `aria-invalid`
for hint/error. Always wrap inputs in `<FormField>` so this is automatic.

### DataTable interaction contract

`<DataTable>` uses desktop ARIA table roles over the existing `.list`
grid styling, plus mobile cards below `md`.

- Prefer `getRowHref` for navigation rows. It renders real links on
  desktop and mobile, so browser open-in-new-tab behavior still works.
- Use `onRowClick` only for non-navigation actions. Rows become keyboard
  activatable with Enter/Space.
- Do not put secondary buttons inside a clickable row. Render actions as a
  dedicated column and stop propagation in the action component, or use a
  non-clickable row.
- Keep `renderCard` mobile markup semantically equivalent to the desktop
  columns. Mobile must not hide the primary identifier, status, or action.
- `columns[].width` and schedule/calendar positioning are approved inline
  style exceptions because CSS grid tracks and absolute positions are data
  derived layout, not design-token drift.

## Design tokens

All visual properties live in `app/globals.css :root` and are mirrored in `tailwind.config.ts`. Never hardcode hex literals or pixel sizes.

### Colors

```css
/* Ink scale — "Pit Wall" steel-biased neutrals (2026-08) */
--ink-12 #0F171B → primary text
--ink-9  #3B4750 → body text
--ink-7  #63707A → secondary text (AA on surfaces)
--ink-6  #8A96A0 → borders, dots only (FAILS AA for text)
--ink-3  #DCE2E7 → strong dividers
--ink-1  #F4F7F9 → subtle bg

<!-- Token source of truth: app/globals.css :root. tailwind.config.ts
     mirrors it byte-for-byte (token-parity lint). Dark "instrument"
     theme overrides these tokens; see the dark block in globals.css. -->


/* Surfaces — steel-cool light (Pit Wall, 2026-08) */
--bg         #EBEEF1 → app body
--surface    #FFFFFF → cards
--surface-2  #F5F7F9 → secondary surface
--line       #DCE2E7 → borders
--line-soft  #E9EDF0 → subtle dividers

/* Brand — one gold accent, reserved for active/primary/money */
--accent       #D9A521 → active state, current location, primary CTA
--accent-bright #ECBE43 → hover / bright
--accent-soft  #FBF2D6 → tag/alert bg
--accent-deep  #7A5A10 → tag/alert text on accent-soft

/* Semantic */
--green / --green-soft / --green-deep
--blue / --blue-soft / --blue-deep
--red / --red-soft / --red-deep
--orange / --orange-soft / --orange-deep
--violet / --violet-soft / --violet-deep

/* Stacking (2026-07-30) — never a raw z-index number */
--z-sticky 20 · --z-popover 30 · --z-overlay 50 · --z-modal 51 · --z-toast 100
(Tailwind: z-sticky/z-popover/z-overlay/z-modal/z-toast)

/* Motion (2026-07-30) — one rhythm app-wide */
--dur-1 0.12s (hover/micro) · --dur-2 0.2s (reveals) · --dur-3 0.25s (overlays)
--ease-out cubic-bezier(.2,.8,.2,1)

/* Focus (2026-07-30) */
--focus-ring   2px solid accent  → :focus-visible outline on controls
--focus-shadow 0 0 0 3px ink/7%  → text-input focus + selection rings

/* Sidebar (warm dark) */
--sidebar-bg    #1C1F23
--sidebar-bg-2  #2A2E34
--sidebar-line  #353A40
```

**Forbidden:** `text-[#XXXXXX]`, `bg-gray-N`, `text-red-500`, `text-amber-700`, legacy aliases (`gunmetal`, `mute`, `faint`, `body`, `offwhite`).

### Border radii

```css
--r-sm: 3px    → chip, tag, badge, kbd, pill
--r-md: 5px    → button, input, segmented, icon-btn
--r-lg: 6px    → card, modal, list, KPI, kanban card
--r-pill: 999px → avatar, fully rounded
```

Tailwind: `rounded-mk-sm/mk-md/mk-lg/mk-pill`. **Forbidden:** `rounded-2xl`, `rounded-3xl`, `rounded-[Npx]`.

### Typography

```ts
text-meta      10px (footnotes, kbd)
text-micro     11px (helper text, counts)
text-caption   12px (table cells, dense info)
text-body      13px (default body)
text-section   14px (section/card titles)
text-lead      15px (emphasized lead text)
text-h3        17px (subheadings)
text-h2        20px (section heads)
text-h1        22px (page titles, display)
```

**Forbidden:** `text-[Npx]` arbitrary.

### Heights / widths

```ts
h-control-sm    26px → btn--sm
h-control       32px → btn (default), input
h-control-lg    38px → btn--lg, modal form input
h-control-touch 44px → mobile/touch CTA, icon-btn mobile
```

Same scale exists for `w-control-*` for square icon buttons.

**Forbidden:** `h-[Npx]`, `w-[Npx]` arbitrary.

## When to break the rules

- **Inline `style={{ ... }}`** for one-off layout (grid template columns, dynamic colors via `var(--…)`). Acceptable.
- **`min-h-[Npx]`** for a textarea constraint, not a control height. Acceptable.
- **Custom `text-[Npx]`** if you've actually exhausted the scale. Open a PR explaining why and consider extending the scale.

## CI lint

`frontend/scripts/lint-design.sh` runs in CI and blocks regressions on:
- `text-[Npx]` arbitrary
- `h-[Npx]` arbitrary
- `gunmetal/mute/faint/body/offwhite` (legacy aliases)
- `rounded-2xl/3xl/xl` (out-of-scale radii — `rounded-xl` allow-listed on
  not-yet-migrated screens; the list shrinks each rewrite phase)
- token parity (`tailwind.config.ts` must mirror `globals.css :root`)
- page-local `const INPUT` / `inputCls` design forks (allow-listed pending)
- raw status hex in JS objects on app pages (allow-listed pending)
- no-op hovers — `hover:X` re-applying the element's own base class

Run locally before pushing:

```bash
cd frontend && bash scripts/lint-design.sh
```

## Adding a new primitive

1. Justify in a 1-paragraph PR description: what pattern does it consolidate? Search for the duplicates first.
2. Place in `components/primitives/`.
3. Document here.
4. If it requires CSS, add to `app/globals.css` under an appropriately commented section.
5. Update `lint-design.sh` if it banishes a previous escape hatch.

## History

- **2026-05-07 Sprint 1**: killed legacy color aliases + dedupe `amber-soft` + StatusBadge unified.
- **2026-05-07 Sprint 2**: warm temperature migration, 3 radii, type/height scales locked.
- **2026-05-07 Sprint 3**: `<Button>` `<Modal>` `<FormField>` shipped, agenda modal migrated.
- **2026-05-07 Sprint 4**: BottomNav role-aware, /estoque mobile cards, /agenda single-day mobile.
- **2026-05-07 Sprint 5**: 4 ghost buttons removed, a11y `text-ink-6 → text-ink-7`, "1 oficina" honest.
- **2026-05-07 Sprint 6**: this README + CI lint.
- **2026-05-16 Rewrite Phase 0**: token-parity guard; Playwright safety net; P0 ink-6/ink-7 drift fixed (globals = source of truth).
- **2026-05-16 Rewrite Phase 1**: PageShell/Toolbar/Segmented/SearchInput/ActionPanel/DataTable/MetricCard/StatusDot/FieldGrid/SettingsSection/SettingsCard/FormAlert/PasswordInput/AuthForm + BR MaskedInputs; FormField label-association hardening; auth (login/cadastro/esqueci/reset) migrated; lint extended (INPUT/inputCls forks, rounded-xl, raw status hex — allow-listed pending migration).
- **2026-07-30 Redesign Phase 1 (primitives)**: useFocusTrap engine (Modal finally traps focus + aria-labelledby); Drawer/Tabs/Tag/Callout; Radix-backed Menu/Popover/Tooltip; cmdk Combobox; DataTable v2 (loading/error+retry/sort/pagination). 16 unit tests.
- **2026-07-30 Redesign Phase 0**: lucide-react + tailwind-variants added; `<Icon>` primitive (curated registry); canonical `Tone` union (Toast `kind`→`tone`, FormAlert `error`→`danger`); z-index/motion/focus tokens; formatter single-sourcing (5 local `fmtBRL` forks, `STATUS_LABEL` ×3, `parseBRMoney` ×2 deleted); dead `KpiCard`/`ClienteCard` removed; 15 no-op hovers fixed + lint ratchet; `uppercasest` typo fixed. Full audit: `temp/design-redesign-2026-07-30.md`.
- **2026-07-30 Redesign Phase 2**: shell on one icon set + naming ("Ordens de Serviço"); Popover-backed sidebar menus; real breadcrumb trail + graded health chip; mobile top chrome (search/bell/health); cmdk command palette (recents, estoque provider); notifications domain (backend feed + bell w/ read state); Toast pause-on-hover + exit + restored toast.error API; dashboard honesty fixes. CommandSearch + NotificationBell left the PENDING allow-list.
- **2026-08 Redesign Phase 3 (OS module)**: operable kanban — @dnd-kit drag-and-drop that runs real status transitions optimistically (rollback + toast on failure), keyboard DnD, pure `kanbanTransition()` legality model in `os-format`; column labels/alerts/priority reconciled (no more "Aguardando peça" ≠ status, labeled "Urgente" tag); list-page honesty (real title, corrected ticket/concluído metrics, fake sync dot removed); PixModal → Modal (light, focus-trapped); os/novo free year input + friendly error; PixModal off the PENDING allow-list. os/[id] detail: 10 status-action buttons → `<Button>` with loading/disabled (no double-submit), `confirm()` on line-item delete, MoneyInput on LineItemEditor + DescontoCard (parseBRMoney + new `moneyToMasked` seed), Icon migration. FotoUpload → full-surface dropzone + drag highlight + per-file progress. PedirModal (CotacaoPanel) → Modal + FormField + PhoneInput. loginOficina/signupOficina types widened to the real AuthResponse. **Still deferred** (largest/riskiest, browser-unverifiable in one pass): os/[id] Tabs restructure + sticky mobile CTA, OSDrawer → Drawer, VozUpload restyle.
