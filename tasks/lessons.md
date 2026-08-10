# Lessons Learned

> Updated automatically after every correction.
> Format: date, feature, what went wrong, rule to prevent it.

---

## 2026-05-20 — `display:'swap'` is not enough; pick `'optional'` for SaaS

- **What went wrong:** After shipping the [[2026-05-19]] next/font fix, Nelson re-tested and the Nova OS button **still** showed the "looks wrong until reload" symptom. The Google Fonts `@import` race was a contributor but not the only cause: next/font's default `display:'swap'` always paints with the size-matched fallback first, then swaps to Inter when the webfont loads. The fallback's *width* matches Inter (via `adjustFontFallback`), but the *glyph shapes* don't — and at the non-standard weight `550` used by `.btn`, the fallback gets synthesized as bolder text, making the swap visually obvious. On reload the woff2 is in HTTP cache → arrives with the HTML → no fallback period visible. So "reload to fix" was the cache-hit pattern, not anything my @import removal addressed.
- **Rule:** For a SaaS where users return daily (cache warm), use `display: 'optional'` on `next/font` — *not* `'swap'`. `optional` says: render Inter if it loads within ~100ms (almost always true with preload + warm cache), otherwise stick with fallback **for this whole session** and never swap. Trade-off: a slow-connection first-time visitor sees Inter only on their second navigation. Acceptable; the alternative is *every* return visitor seeing a glyph swap on cold cache, which is worse.
- **Rule:** When a "looks wrong until reload" complaint persists after a font fix, don't re-test on a reload — that's the cache-hit path. Test in a fresh incognito window every time, or hard-reload with cache disabled (DevTools Network → Disable cache). My PR #3 verification missed this because I trusted the lint + static review and didn't reproduce the cold-cache state.

---

## 2026-05-19 — Don't load the same webfont two ways

- **What went wrong:** Nelson reported the "Nova OS" buttons "always initiate with this design, I have to reload to let it normal" — wide/loose on first paint, tight after a reload. Root cause: fonts were loaded **twice** — `next/font/google` Inter on `<body>` (self-hosted, preloaded) *and* a render-blocking `@import url(fonts.googleapis.com…&display=swap)` at the top of `globals.css`. `--sans: 'Inter'` resolved to the *external* import's generic family, not the next/font face, so auto-width elements (buttons sized by text) reflowed when the network font finally swapped in. A reload served it from HTTP cache fast enough that first paint was already correct — the classic "looks wrong until reload" tell. Fix: load Inter **and** JetBrains Mono via `next/font` with `variable:` CSS vars + `display:'swap'`, delete the `@import`, and point `--sans`/`--mono` (globals.css) and `fontFamily` (tailwind.config.ts) at `var(--font-sans)`/`var(--font-mono)`. next/font's `adjustFontFallback` (default on) emits a size-matched fallback, so there's no reflow during swap.
- **Rule:** Load each webfont exactly once, through `next/font`. Never pair it with a CSS `@import`/`<link>` to Google Fonts — the duplicate is render-blocking, defeats preload, and reintroduces FOUT/CLS. If a token (`--sans`) names a generic family, make sure that family is the one next/font actually serves (`var(--font-*)`), not a coincidentally-named external face.
- **Rule:** "Looks wrong until I reload" with no className/state change is almost always a load-order/asset race (font, CSS chunk), not a layout-logic bug. Reproduce by reasoning about *what's cached on reload that wasn't on first paint* before reaching for component-level fixes.
- **Rule (UX):** A destructive/irreversible action (logout) must not fire on a single click of a passive-looking row. The sidebar account block now opens a menu (account info + explicit "Sair"); pattern mirrors `WorkspaceSwitcher` (click-outside + Esc). Also pruned the sidebar's decorative "Buscar" button — it only proxied focus to the topbar ⌘K search and read as dead UI (same aspirational-affordance smell as the 2026-05-14 dead `kbd` prop).

---

## 2026-05-15 — Naming is the cheapest restructure

- **What went wrong:** Configurações had two tabs that sounded identical to users — "Equipe" (mecanicos with specialty/commission, feeds the OS-assignment dropdown) and "Usuários" (user accounts with role/login). Nelson questioned the split: "make sense we have 'equipe' and 'usuarios'? because every mechanic will have a user". The split was technically justified (different tables, different purposes — a mecânico in the dropdown doesn't need a login, a user with role=mecanico doesn't need a commission record), but the *labels* hid the distinction.
- **Rule:** When users question whether two tabs should be merged, before merging the data model, **try renaming first**. Most "redundant tab" complaints are actually "ambiguous label" complaints — the conceptual distinction exists, the label doesn't surface it. Cost of rename: minutes. Cost of merge: hours + risk of breaking referenced code (MecanicoSelect on OS detail uses `mecanicos` directly).
- **Rule:** Rename pattern: pick labels that describe **what's unique** about each tab, not the entities they wrap. "Usuários" → "Equipe" (focus: who can log in / access this oficina). "Equipe" → "Mecânicos" (focus: who can be assigned an OS). Each label is now self-describing.
- **Rule:** Renames must include backwards-compat for URL params. The new `_initialSection` redirects `?tab=usuarios` → `equipe` so any saved bookmarks or external links from past chats / docs still land on the right tab. The redirect is one line; without it, links rot silently.

---

## 2026-05-14 — Design lint passes, build still breaks: trust tsc

- **What went wrong:** Shipped `1db7eab` (agenda dynamic row height) — added a `useEffect` for the resize handler, but the existing `import { useState, useMemo } from 'react'` was never extended. Local design lint passed (it doesn't run tsc). Vercel build broke with `Cannot find name 'useEffect'`. Cost: a hotfix commit + brief prod outage on the build pipeline (deploy didn't ship until `8d5d5f4`).
- **Rule:** The design lint is necessary but not sufficient. Any commit that adds a new React hook / imported symbol must also pass `tsc --noEmit` locally before push. On this slow filesystem `tsc` takes a few minutes; the cost of the check is much smaller than the cost of a hotfix-cycle round-trip + the customer-facing "deploy failed" Slack ping.
- **Rule:** When adding a hook in a file that already imports from `react`, treat the import line as part of the change. Two seconds of editor-assisted "extend the import" saves the round-trip. Same shape as forgetting `import re` after using `re.compile` in `storage.py` (caught during the security sweep — 2026-05-11).
- **Rule:** Hotfix commits should reference the SHA of the breaking commit in the message. `fix(agenda): import useEffect to unbreak the build (1db7eab)` lets git log / blame find the cause quickly. Don't rely on commit chronology — the next bisect won't.

---

## 2026-05-14 — Chat bodies match WhatsApp conventions, not markdown standard

- **What went wrong:** Templates (e.g. "*Oficina do Zé (Teste)*") used single-asterisk bold — the WhatsApp convention. The chat thread rendered the body via plain `{m.body}` so users saw literal `*Oficina do Zé (Teste)*` instead of bold. WhatsApp clients render single-asterisk bold; standard markdown uses `**bold**` (double). The team's templates rightly use the WhatsApp shape, but the in-app mirror was rendering them as Markdown text.
- **Rule:** When the app mirrors content from another platform's text format, render with **that platform's conventions**, not markdown's. WhatsApp bold = `*foo*`, italic = `_foo_`, strikethrough = `~foo~`, monospace = `` `foo` ``. The mirror must match the customer's source-of-truth (their WhatsApp screen) so support conversations stay consistent.
- **Rule:** Tiny tokenizers (~30 LOC, no dependencies) beat markdown libraries for narrow cases. Pulling in `react-markdown` or `marked` adds 30-100KB for what's a 30-line problem. The dependency-cost-to-feature-cost ratio only makes sense when you actually need GFM tables, fenced code blocks, etc.
- **Rule:** Always autolink http(s) URLs in user-shown text. Plain text URLs in a chat are 90% likely to be clicked but force the user to copy-paste. The cost (5 lines for a regex + `<a>`) is permanent UX win.

---

## 2026-05-14 — A single feature should have one button, not two

- **What went wrong:** Nelson noticed "Nova OS" buttons looked inconsistent — sometimes large yellow `btn--accent`, sometimes small dark `btn--primary btn--sm`. Root cause: there are **two separate Nova OS buttons** on the `/os` page — one in the global topbar (`(app)/layout.tsx:145`, small dark) and one in the page header (`os/page.tsx:113`, large yellow). They render simultaneously when you're on `/os`, so the user sees two different-sized CTAs for the same action. Not a hydration bug — just literal duplication shipped weeks ago.
- **Rule:** A primary action should have **one canonical button** in the app. If the topbar already has Nova OS, the page header doesn't need one — the topbar is global, always visible, and a page-header copy is noise. Same applies to "Salvar" (one location per form), "Apagar" (one per row), etc. Audit page-level CTAs against the topbar/sidebar before adding a new one.
- **Rule:** When two same-named buttons exist in different locations and look different, the answer isn't usually "make them match" — it's "delete one." Visual consistency follows from semantic singularity. If you genuinely need a CTA in two places, they should be visually identical (same variant, same size) AND have different labels that explain why ("Nova OS rápida" vs "Nova OS detalhada", etc.).
- **Rule:** The dead `kbd` prop on the `Button` primitive — left over from the audit-day Sidebar/KeyboardHelp purge — had survived for a week with zero callers. Same recurring pattern: aspirational props/CSS classes that ride along through "we'll wire it up later" until somebody actually tries to use them. Pruned today (Button.kbd, .btn__kbd CSS, .nav-item__kbd CSS).

---

## 2026-05-14 — LLM data needs both prompt strictness AND parse-time validation

- **What went wrong:** After enabling cotação LLM in prod (set `ANTHROPIC_API_KEY` on Railway), Nelson immediately saw 4 of 5 results with `R$ 0,00` and 1 real price. The LLM was returning real Brazilian suppliers (Mercado Livre, Empório dos Filtros, Catalisadores Automotivos, etc.) but the price field came back as empty / "sob consulta" / unparseable for most. The prompt said "Se algum campo não estiver disponível, use string vazia (mantenha o campo)" — too permissive for `price`, which is the **load-bearing field** of a cotação.
- **Rule:** When asking an LLM for structured data, identify the **load-bearing fields** (the ones without which the row is useless) and instruct it to *drop the entire row* rather than return an empty value for those fields. For cotação: price < R$ 1 means the row is unsellable to the workshop → drop it. The prompt now says "**PREÇO É OBRIGATÓRIO. DESCARTE essa oferta**" in bold + explicit examples of when to drop.
- **Rule:** Backend must validate even when the prompt is strict. LLMs are unreliable about following negative instructions ("don't return X"). Always pair a "be strict" prompt with a parse-time filter that drops rows violating the contract. The cost of an extra filter line is zero; the cost of showing fake R$ 0,00 prices to a paying workshop is trust.
- **Rule:** Threshold filters work better than presence filters for LLM output. `price < 1` catches both "" → 0 AND "preço sob consulta" → 0 AND "R$ 0,00" AND parser-failure cases — all of which produce 0 for different reasons but are equivalent in terms of "this row is useless." Don't try to distinguish them at the storage layer.
- **Rule:** Web_search-using LLM agents prefer category/listing pages over product detail pages by default (they're listed first in search results). Prompt explicitly: "Prefira navegar para a página específica do produto." This is the meta-fix for the entire "price not visible" class of issues — listing pages often hide prices behind "consulte preço" while product pages always show them.

---

## 2026-05-14 — Silent fallbacks to stubs are a feature outage

- **What went wrong:** Cotação de peças shipped 2026-05-06 with an LLM client (Claude + web_search tool) and a `MecanizouStub` fallback for dev. When `ANTHROPIC_API_KEY` is unset, `make_cotacao_client` silently returned the stub — which always returns the same 3 hardcoded rows ("AutoPeças BR / PecasFácil / DistribuidoraNacional"). Nelson noticed today (2026-05-14, **8 days after shipping**) that production was running on the stub. No log, no alarm, no UI hint. The feature had been broken for over a week.
- **Rule:** Every prod-default-stub fallback must do three things at once: (1) log ERROR in prod (matches the email-misconfig pattern from 2026-05-12), (2) surface the state via the `/api/auth/me/integrations` endpoint so the admin can see it in Configurações without reading logs, (3) show an in-context banner in the affected UI ("Modo demonstração: resultados fictícios"). The user must be able to tell mock from live without grepping config.
- **Rule:** When you ship an integration with a stub fallback, write the prod-vs-stub indicator at the **same time as the fallback**. The "I'll add visibility later" track ends with the integration silently broken for a week. Same shape as the email factory (M7 fix 2026-05-12) — never again ship a silent stub.
- **Rule:** The integrations status endpoint is a contract between deploys and admins. Every newly-added optional integration (Anthropic API, Resend, Twilio, NFe, future Stripe etc.) should add a sub-object to `IntegrationsStatusResponse` with `{connected, mode}` so the admin tab + per-feature banners always know the live state.

---

## 2026-05-14 — Stale audits eat session time

- **What went wrong:** `tasks/landing-audit.md` is dated 2026-05-07. Trying to execute its P1+P2 items today (2026-05-14), I found:
  - P1 #5 (`FOTO` placeholder) — already removed; the testimonials use `Avatar`-style initials. The CSS class `.photo-placeholder` was still in `landing.css` but unused.
  - P1 #6 (placeholder CNPJ) — already removed from the footer.
  - P1 #7 (8 broken `href="#"` footer links) — already trimmed; the footer now keeps only Produto anchors + /login + /cadastro.
  - P2 sticky nav — already shipped (`.nav { position: sticky; backdrop-filter: blur(12px) }` in landing.css, with `.nav.is-scrolled` for the stronger backdrop after scroll).
  - P2 hero metric counter — already shipped (`useCountUp` in `Hero.tsx:44`).
  - P2 Reveal component — already shipped (`Reveal.tsx`).
  
  I had to read each component to verify the audit's claims. Roughly 7 of 12 P1 items were already done. The audit's prescriptions for the remaining items either need product input (customer counts, AWS claims, prices) or product-asset decisions (demo video, real testimonial photos).
- **Rule:** Audit docs decay fast — assume any audit > 2 weeks old has been partially executed. Before working an audit item, **grep for the specific symptom** the audit describes; don't just trust the bullet. The cost of an extra `grep` is seconds; the cost of "fixing" what's already fixed is minutes plus a confusing commit.
- **Rule:** When an audit item is verified stale, *strike it from the audit doc in the same commit you verified*. Otherwise the next person/session repeats the wasted lookup. The audit doc is a living checklist, not a journal.
- **Rule:** Dead CSS rules (`.photo-placeholder` with zero consumers) are the same shape as dead api.ts exports — invisible, easy to leave behind, accumulate confusion. Sweep `landing.css` against `frontend/components/landing` references when refactoring landing markup; same pattern as the api.ts quarterly sweep.

---

## 2026-05-14 — A list endpoint is part of "the feature," not a separate scope

- **What went wrong:** `tasks/backend-orphans.md` #1 (multi-oficina membership admin) listed two backend routes (`POST` grant, `DELETE` revoke) and said "build the UI." When I went to build it I discovered there was no `GET /api/oficinas/memberships` — the backend repo had `list_by_oficina` but it was never wired to HTTP. So the only way to *show* the current member list was to add a new backend endpoint. The repo's `list_by_oficina` had clearly been written *in anticipation* of someone needing it, but no one ever did. Built it today as part of the same commit as the UI.
- **Rule:** When documenting a backend orphan for later UI work, explicitly check that the **listing** endpoint exists alongside the **mutation** endpoints. If you can mutate something but can't list it, you can't build a CRUD admin without round-tripping back to the backend. The grant/revoke pair felt complete on paper but was structurally insufficient.
- **Rule:** When a repo method has zero callers and looks "pre-built" (no HTTP route exposes it), it's an *unfinished feature*, not a useful primitive. Either wire it up now or delete it — leaving it as a tease for future work mostly produces confusion when someone tries to call it via the API and gets 404.
- **Rule:** When designing multi-tenant lists (memberships, audit, etc.) attach a discriminator that lets the UI segregate primary-vs-secondary cases. `is_primary` here lets EquipeTab show created-here users in one table and invited guests in another — without it, the page would have to do extra joins client-side or, worse, lump them together (which would confuse the admin about who "owns" each row).

---

## 2026-05-14 — Lint regex must match the API, not the syntax shorthand

- **What went wrong:** The 2026-05-13 housekeeping commit added a lint blocking `window\.confirm\(|window\.prompt\(` after the ConfirmModal rollout. Today's audit-cleanup work (shipping `resetarSenhaUsuario` UI) found three sites using bare `confirm('...')` that slipped past — two in `UsuariosTab.regen` / `UsuariosTab.remove` (existed before the audit and were never flagged) and one in `components/os/FotoUpload.tsx:35` (which my own 2026-05-12 audit *missed entirely*). The lint caught the literal token `window.confirm` but not the equivalent bare `confirm()` — JS scoping makes them identical, but the regex didn't know that.
- **Rule:** Design lint regexes must match the API's *signature*, not a particular spelling. For `confirm/prompt/alert`, the distinguishing feature is that the native API takes a string literal (`confirm("Remover?")`) while the SaaS-grade `useConfirm()` hook takes an object (`confirm({ message: "..." })`). The regex `\b(confirm|prompt|alert)\(['\``"]` matches the former and skips the latter cleanly — that's the canonical pattern to use for native-API blocks.
- **Rule:** When you add a lint rule, audit the *whole codebase* against the rule once before declaring it shipped. The v1 regex passed lint on 2026-05-13 because the only sites at that moment used `window.confirm` explicitly. The day-0 audit of an existing rule against the existing code catches every form the rule is meant to forbid — not just the one the most recent commit introduced.
- **Rule:** Re-adding an api.ts wrapper that was deleted as "dead" must come with the UI that uses it, in the *same commit*. `resetarSenhaUsuario` was deleted 2026-05-12 because no UI called it. Re-adding it today with the UI in 6a11342's successor commit keeps the wrapper honest — never lives in isolation again.

---

## 2026-05-13 — Backend endpoints can exist for months with no frontend

- **What went wrong:** Audited `frontend/lib/api.ts` and found 6 dead exports — wrappers for backend routes that no UI ever called. Three of them were *cancelled features* (URL builders replaced by safer download functions; one localStorage getter never read). The other three were *real features waiting for UI* (multi-oficina membership admin, admin password-reset for another user, vehicle history by placa). All six had lived in api.ts for months. Future contributors / AI agents reading api.ts saw `adicionarMembro` exported and reasonably assumed "this feature is shipped" — which led to confused product conversations and at least one wasted hour. The vehicle-history endpoint specifically had been shipping for months with a `/os/novo` form comment saying "marca/modelo é preenchida automaticamente" — pure lie, since nobody wired the lookup. Built it 2026-05-13 as one of the first concrete features since the audit.
- **Rule:** When shipping a backend endpoint, **ship the consumer in the same PR**, or document it in `tasks/backend-orphans.md` with the proposed UI shape + effort estimate. Half-shipped features are worse than unshipped ones because they consume reading time without producing user value.
- **Rule:** Audit `frontend/lib/api.ts` exports every quarter. Any function with zero callers outside `api.ts` itself is either (a) a duplicate to delete or (b) a missing UI to flag. The cost of carrying dead wrappers is paid every time someone reads the file.
- **Rule:** When deleting a dead api.ts wrapper because the UI doesn't exist, also note the orphaned backend route. Re-adding the wrapper is trivial; re-deriving the backend tests + validators + tenant scoping is not.

---

## 2026-05-13 — Best-effort UI enrichment has different error-handling rules than primary actions

- **What went wrong:** The new placa-autofill flow on `/os/novo` calls `GET /api/veiculos/{placa}` to prefill marca/modelo/ano. The earlier lesson (2026-05-13 "UI promises") said "silent catches are forbidden — always toast or inline." But this lookup is **enrichment**, not action. If it fails: (a) user has full ability to type the fields manually; (b) a toast saying "couldn't look up the vehicle history" trains users to dismiss toasts; (c) the user didn't ask for the lookup explicitly so erroring at them is rude. Same shape on the `/os/[id]` "Histórico do veículo" panel — if the fetch 500s, just don't show the card.
- **Rule:** Silent `catch` is forbidden for **user-initiated actions** (save, send, delete). It's correct for **background enrichment** (lookups that happen as a side-effect of typing, prefetches, optional panels). The difference: did the user explicitly ask for the network call?
- **Rule:** When writing a `catch { /* best-effort */ }`, the comment must say *best-effort* (not *silent*) and a brief reason. The design-lint regex catches `/* silent */` specifically to force this discipline — `/* best-effort: failure just skips the autofill */` is the intended form.
- **Rule:** "Veículo conhecido" status banner is the right pattern for enrichment success: surface that we did something useful, but don't punish failure with errors. Apply this shape to future enrichments (suggest-fornecedor, suggest-mecânico, etc).

---

## 2026-05-13 — A scaffold left behind quietly corrupts the codebase docs

- **What went wrong:** Mecaniko was bootstrapped from a LangChain/Pydantic-agent template — `agent.py`, `guardrails/`, `tools/`, `observability/AgentTracer`, an SSE `POST /chat` endpoint, a frontend `lib/sse.ts` + `useStream` hook, and a `.claude/CLAUDE.md` documenting all of it. Months later, the SaaS pivoted entirely (OS / clientes / WhatsApp). None of the scaffold was used anymore. Two consequences: (1) CLAUDE.md kept telling new contributors / AI agents to "wrap agent calls with `validated_invoke()`" and "use `streamChat()` for streaming" — neither of which applies to the SaaS code, so every new contributor wasted hours figuring out the disconnect. (2) A same-name import shadow (`from mecaniko.api.routes.chat import router as chat_router` immediately overridden by `from mecaniko.chat.routes import router as chat_router`) silently unregistered the agent SSE endpoint with no error — a footgun for anyone reviving that path.
- **Rule:** When a project pivots, *delete the original scaffold and rewrite the docs in the same commit*. Don't leave dead modules + lying docs hoping someone gets to them later. The cost of carrying both is paid every time a contributor reads the codebase.
- **Rule:** Same-name imports are a code smell. `chat_router` was both the agent SSE router AND the WhatsApp chat router, defined by import order. Anytime two `from X.Y import router as same_name` lines exist, the linter should flag them, or the modules should be renamed (`agent_chat_router` / `whatsapp_chat_router`).
- **Rule:** Dead exports in `lib/api.ts` are worse than dead routes on the server. The server is invisible to humans reading the codebase; the API client surface gets imported and confuses everyone who reads it. Sweep the api.ts every quarter and delete anything with zero callers, even if the backend endpoint still works — the absence of a wrapper means there's no UI, which is the actual signal.

---

## 2026-05-13 — UI promises that the code doesn't keep

- **What went wrong:** The sidebar rendered `<kbd>` badges (W / M / A / P / C / D) next to each nav link, and the `?`-keyboard-help modal listed `N` for Nova OS plus `G+O/D/A/C/E` for page nav. **None of those keys had a handler anywhere in the app.** Only `?`, `⌘K`, and `Esc` actually fired. Same shape on /os: two `<button className="chip">` elements ("Prioridade" + "Filtro") with no `onClick`. They looked clickable, did nothing.
- **Rule:** Every interactive-looking element must do something. If a chip / button is rendered for design-symmetry reasons, give it the disabled state OR remove it. The minimum to "ship" a keyboard shortcut is the global handler — UI hints about a key that doesn't work are worse than no UI at all because they make the user feel broken.
- **Rule:** Help screens that document shortcuts must be derived from the actual handler map, not hand-curated. If hand-curating, treat each entry as a contract; deleting a handler must delete the doc entry in the same commit.
- **Rule:** Silent `catch { /* silent */ }` is a UI lie too. If the API fails, the user assumes the data is empty/absent and acts on that — which can be wrong. Always surface the failure (toast for transient, inline alert for relevant-to-this-form, Sentry for unexpected) or re-raise.

---

## 2026-05-13 — Native browser dialogs break the design system

- **What went wrong:** 6 destructive actions in the SaaS used `window.confirm()` for confirmation: cancel OS, delete despesa, delete agendamento, delete peça, remove logo, hide onboarding checklist. Each one popped the browser's native chrome dialog — wrong typeface, wrong colors, wrong button positions, ignores the warm-paper aesthetic — every one of which is a "this product feels half-finished" cue.
- **Rule:** Never `window.confirm` / `window.prompt` in product UI. Build a `useConfirm()` primitive (Promise<boolean>) on top of the Modal primitive once, then call sites become `if (!(await confirm({ ... }))) return`. The design lint (`scripts/lint-design.sh`) now blocks `window.confirm(` to prevent the regression.
- **Rule:** When introducing a primitive like `ConfirmProvider`, mount it once at the layout level next to the other providers (`ToastProvider`). Don't make each consumer wire its own modal state.

---

## 2026-05-12 — Multi-tenant scoping must be enforced at the repository layer

- **What went wrong:** Six OS endpoints (`upload_foto`, `upload_voz`, `enviar_aprovacao`, `iniciar_os`, `concluir_os`, `pagar_os`) called `OSRepository.find_by_id(session, os_id)` without checking `oficina_id`. Any authenticated tenant could mutate OSes belonging to *any* other workshop just by guessing/leaking a UUID. The Bearer token authenticated *who* you were but the route didn't ask *whose data* you were touching. A pen test would have caught this immediately; a code reviewer reading one endpoint in isolation wouldn't.
- **Rule:** Lookups by ID on tenant-owned tables must accept `oficina_id` as a required (or default-`None`-but-checked) parameter. Default to scoped; the caller must opt out explicitly. `find_by_id(session, id, oficina_id=oficina.id)` should be the only shape used by request handlers; the unscoped form belongs to admin scripts and webhooks.
- **Rule:** Any time a new endpoint receives a UUID from the path, the first three lines must be (a) load the resource, (b) check `oficina_id`, (c) 404 if mismatch. This pattern should live in a single helper if it shows up more than twice — but never inlined as "the route reads the row, the service trusts the row."
- **Rule:** When the audit surfaces a class of bug ("missing tenant scope"), fix *all* of them in one commit. Splitting into "OS endpoints today, clientes tomorrow" leaves a wedge open for whichever endpoint missed the sweep.

---

## 2026-05-12 — Uploads need both a size cap AND a content-type allowlist before storage.save

- **What went wrong:** `POST /os/{id}/fotos` and `/voz` read the entire UploadFile into memory and handed it straight to `storage.save()`. No size limit (DoS via 4GB upload), no content-type check (anyone could store HTML/JS/SVG-with-script under a `.jpg` extension). On LocalStorage backend, an attacker-controlled `UploadFile.filename` like `../../etc/passwd` could escape the uploads dir entirely.
- **Rule:** Every file upload endpoint must enforce three guards before calling the storage backend: (1) content-type allowlist with a `_FOTO_MIMES` / `_VOZ_MIMES` set, (2) byte-size cap checked *after* `await file.read()`, (3) filename sanitization at the storage layer (regex allowlist + length cap, '..' collapse).
- **Rule:** LocalStorage must resolve every write/delete path against a base dir and reject anything that escapes it (`_safe_path` pattern). S3-backed prod is naturally immune (no filesystem traversal) but dev/local instances live on disk and a path-traversal sandbox escape is a real CVE — protect both.
- **Rule:** When designing a storage abstraction, sanitization belongs *inside* the backend, not at every caller. Callers should be able to pass `file.filename` (untrusted) directly; the backend renders it harmless.

---

## 2026-05-12 — User enumeration leaks through both status codes AND timing

- **What went wrong:** `/api/auth/login` returned different status codes for "unknown email" (401, ~ms), "wrong password" (401 *after* bcrypt verify, ~50-200ms), and "inactive user" (403 "Usuário inativo"). Three signal channels: status code, response body, and wall-clock latency. Attackers could enumerate the entire usuarios table just by timing requests with a wordlist of emails.
- **Rule:** Login (and any "verify credentials" endpoint) must do exactly one `bcrypt.verify` on every code path. Resolve `target_hash` to a real hash or to a precomputed `_DUMMY_HASH` *before* the verify, then call verify once unconditionally. This collapses timing-leak to within a few ms of network jitter.
- **Rule:** All authentication failures must return the same status code and body. No "Usuário inativo" / "Conta bloqueada" / "Email não encontrado" — even when the legitimate user benefits from a clearer message, the enumeration cost outweighs the UX gain. Direct inactive users to support via a separate channel (the audit log + email).
- **Rule:** `/forgot-password` endpoints must always return 204 regardless of whether the email exists. This is already the right pattern in `auth_reset/routes.py` — preserve it.

---

## 2026-05-12 — Behind a TLS-terminating proxy, slowapi must read X-Forwarded-For

- **What went wrong:** `slowapi`'s default `get_remote_address` reads `request.client.host`, which on Railway is always the proxy IP. Every request would key against the same value and the "5/minute" limit becomes a global cap shared by every visitor. Same mistake as the Twilio webhook scheme detection — Railway terminates TLS at the edge.
- **Rule:** When wiring slowapi (or any IP-keyed rate limiter) on Railway / behind any reverse proxy, write a custom `key_func` that reads `X-Forwarded-For` first and falls back to `request.client.host`. The first hop in the comma-separated XFF header is the real client.
- **Rule:** Same applies to anything that "sees the client IP": signature verification (Twilio uses URL scheme, fixed by `X-Forwarded-Proto`), rate limiting (uses IP, fixed by `X-Forwarded-For`), audit logs, IP allowlists. Document the proxy-aware pattern once in `rate_limit.py` and reuse.
- **Rule:** In-memory slowapi storage is fine for single-worker Railway dynos. The moment we go horizontal, swap `storage_uri` to `redis://...` — same decorators, no code change. Don't over-engineer with Redis on day 1.

---

## 2026-05-07 — Design system fork is the highest-leverage debt to repay

- **What went wrong:** The frontend ran two parallel design systems for months. System A used semantic CSS classes from `globals.css` (`.btn`, `.input`, `.kpi`); System B reimplemented every primitive with Tailwind utilities + legacy aliases (`gunmetal`, `mute`, `faint`). Same OS would render with two different StatusBadges depending on which page rendered it. ~290 occurrences of `text-[Npx]` arbitrary values, ~43 of `h-[Npx]`. New features (estoque, agenda, configurações usuários) all reinvented forms instead of using `.input/.field`. Mobile fitness was broken on /estoque (6-col grid that doesn't fit) and /agenda (single-day cards 54px wide, 5 chars of title visible).
- **Rule:** A "two-system" fork is invisible to users in any single screen but compounds. Audit the design system every quarter. Specifically: count `text-[`, `h-[`, hex literals in className, and counts of duplicate primitives (e.g. two `<StatusBadge>` files). If any number is non-trivial, schedule a hygiene sprint *before* shipping the next big feature.
- **Rule:** Codemod-able fixes (legacy aliases → tokens, hex literals → tokens, default Tailwind colors → semantic tokens) should be done in one sweep. Repaying drift incrementally produces no visual delta and keeps the cognitive load high. One commit "feat(design): hygiene pass" hits 30+ files mechanically and is bisectable.
- **Rule:** After consolidating tokens, ship a CI lint that bans the escape hatches (`text-[Npx]`, `h-[Npx]`, legacy aliases, `rounded-2xl`, `text-red-500`). Without it, the next contributor (or AI agent) reaches for the escape hatch and the fork starts again.
- **Rule:** Decide warm vs cool palette once, write it down. Mecaniko picked warm (#FAF9F5 paper bg, #1C1F23 ink-12) to match landing's aesthetic and to differentiate from cool-cinza competitors (Linear/Pipedrive/Attio). The accent yellow was always warm-leaning; cool ink scale was fighting it.

---

## 2026-05-07 — Mobile fitness is a feature decision, not a polish item

- **What went wrong:** /estoque list rendered 6-column grid (560px fixed) on iPhone — buttons overlapped, can't tap "Apagar". /agenda calendar gave each day 54px on mobile — agendamento title cut to 5 chars. Both shipped to "improve estoque/agenda" without asking how a mecânico holds the phone.
- **Rule:** New pages must render correctly on iPhone 12 (375px) before merge. Specifically: no horizontal scroll, every interactive control reachable, primary content readable without truncation. CI doesn't catch this — manually open Chrome DevTools at 375px when reviewing.
- **Rule:** Tables work on desktop, fail on phones. For lists with > 4 columns, render two: `<DataTable>` ≥md, stacked cards <md. Same data, two layouts, viewport-controlled. The +/− adjust buttons in /estoque became 44×44px on mobile (HIG/Material standard) — worth doubling the size when the user is in a greasy shop.
- **Rule:** Calendar grids fall apart in single-day-per-column layouts on phones. Switch to single-day with horizontal day picker below 768px. The data fetch can cover a wider window so swipe is instant.

---

## 2026-05-07 — Storage abstraction must hide URL-vs-path divergence from callers

- **What went wrong:** Original `Storage.save_file()` returned a relative path (`os/{id}/fotos/{filename}`); the route then prepended `/uploads/` via `_photo_url()` before storing in DB and serving to frontend. When migrating to S3 (where the storage layer naturally produces absolute URLs), this two-stage decoration would have leaked: callers store `os/abc/x.jpg` for S3 → frontend prepends `/uploads/` → 404, or storage returns `https://...` → routes prepend `/uploads/` → broken double-prefix.
- **Rule:** A storage abstraction should return *the value the consumer stores in the DB and the frontend ultimately fetches*. No further decoration. LocalStorage returns `/uploads/{prefix}/{filename}`; S3Storage returns `https://{public_base}/{prefix}/{filename}`. Both are valid URLs the frontend can resolve.
- **Rule:** Keep `_photo_url()` as a *defensive normalizer*, not a *required decorator*. It handles legacy DB rows (raw `os/abc/x.jpg` from before this refactor) by prepending `/uploads/`, but new rows arrive already in URL form and pass through unchanged. This means the migration script can rewrite DB values in-place to absolute URLs without touching the route code.
- **Rule:** Backwards-compat aliases (`Storage = LocalStorage`, `save_file = save`) cost nothing and let test files + older callers keep working through the migration. Only retire them once a full sweep confirms no callers remain.

---

## 2026-05-07 — Multi-user pivot must keep legacy oficina-as-user tokens alive

- **What went wrong:** Initial draft of multi-user roles wanted to ditch the `oficinas.api_key` lookup entirely and treat `usuarios.api_key` as the only valid Bearer source. Would have killed every running session, every seed fixture, and every test using `pilot-secret-key` the moment 015 deployed.
- **Rule:** When migrating an auth model, keep the old lookup path as a fallback for at least one release cycle. Even if the migration backfills perfectly in production, fixtures and dev seeds may not run it. `auth.get_current_oficina` resolves usuarios first, falls back to oficinas — both work indefinitely.
- **Rule:** Migrations that backfill credentials must use Python datetime, not `NOW()` SQL. SQLite doesn't have `NOW()`; the same migration needs to run on Postgres prod and SQLite dev. Use a bound parameter `{"now": datetime.now(timezone.utc)}` in `bind.execute(sa.text("..."), {...})`.

---

## 2026-05-07 — Audit log entries must commit in the same transaction as the action

- **What went wrong:** First draft had `log_audit()` open its own session and commit independently. Risk: action commits, audit fails (e.g., JSON encoding bug) → silent gap in the log. Or audit commits, action rolls back → ghost entry "OS paid" with no payment.
- **Rule:** `log_audit()` only does `session.add()`; the route owns the commit. If the action rolls back, the audit row goes with it. If the audit insert raises, the action also rolls back — the user retries and gets a clean state.
- **Rule:** Snapshot mutable fields (user_email, user_role) into the audit row at write time. Don't store FK-only and join later — by the time someone reads the log, the user may have been deleted or had their role changed.

---

## 2026-05-06 — Ruff line-length explosion when adding many features in a session

- **What went wrong:** A long session that touched ~12 files and added 3 new modules accumulated 39 ruff errors in CI (33 E501 line-too-long, 4 I001 unsorted imports, 2 F401 unused). The author wasn't running ruff between commits, so it only caught at the GitHub Actions step after pushing 4 commits.
- **Rule:** After committing any backend change, run `uv run ruff check src/ tests/ --fix` locally before pushing. The `--fix` flag handles I001 and F401 automatically; only E501 needs manual breaks. Don't push streaks of 3+ commits without a single ruff sweep.
- **Rule (long format strings):** When embedding a multi-line CSS/HTML string inside a Python f-string heredoc, hoist the long static portion to a module-level constant (e.g., `_PRINT_STYLE`). Python's f-string parser counts each line independently for E501, so a 100-char CSS rule will trip the linter even if it's inside a triple-quoted block.
- **Rule (deeply nested ternaries in dict literals):** Repeated `{x.field if x else None}` ternaries across multiple dict keys reliably push past 100 chars. Extract into a `_field(x, "name")` helper. Dropped 5 long lines to 1 line each in `os/routes.py` listar_os.

---

## 2026-05-06 — Railway deploy: bare `alembic` not on PATH

- **What went wrong:** Setting "Custom Start Command" in Railway dashboard to `alembic upgrade head && uvicorn ...` failed with `The executable 'alembic' could not be found`. `alembic` is installed inside the uv-managed `.venv`, not on system PATH. The custom start command bypassed the Dockerfile CMD's `uv run` prefix.
- **Rule:** Never set a custom start command in Railway when using uv. Bake the migration step into the Docker image via an entrypoint script that uses `uv run`. Custom start commands silently override `Dockerfile CMD`, hiding the proper venv-aware invocation.
- **Rule:** For any Python project using uv with managed dependencies, the production start command MUST go through `uv run <bin>` or activate the venv first. Bare `python`, `alembic`, `uvicorn` don't exist on PATH after `uv sync`.
- **What we did:** Added `docker-entrypoint.sh` that runs `uv run alembic upgrade head && exec uv run uvicorn ...`, copied `migrations/` and `alembic.ini` into the image, switched CMD to the entrypoint. Side effect: migrations now apply automatically on every Railway deploy — eliminates the "ship migration → 500 in prod until manual apply" loop that hit us with 004 and 005.

---

## 2026-05-06 — Static file serving was missing for uploaded photos

- **What went wrong:** `Storage.save_file()` returned a relative path like `os/{id}/fotos/foo.jpg` and stored it on disk under `./uploads/`, but FastAPI never mounted that directory. The frontend tried to load `<img src="os/abc/fotos/foo.jpg">` which resolved against the current page URL → 404.
- **Rule:** Whenever a route writes a file to disk and stores its path in the DB, also wire `app.mount("/uploads", StaticFiles(directory=storage_path))` in main.py at the same time. Storage without a serving mount is dead weight.
- **Rule:** Normalize stored paths in API responses with a `_photo_url()` helper that prepends `/uploads/` (and passes through absolute URLs / already-prefixed paths). Frontend `photoUrl()` helper prepends the API base URL. This handles legacy data formats and S3 migration in one place.

---

## 2026-05-06 — Pipedrive-style scroll: revert when restructuring breaks unrelated pages

- **What went wrong:** First attempt to pin sidebar+topbar wrapped `<main>` in `flex-1 min-h-0 overflow-y-auto` on top of restructuring the entire (app) layout. User reported "can't scroll anything" — the change broke vertical scroll on long pages because the flex sizing degraded silently in some scenarios.
- **Rule:** When the user asks "make X sticky", default to `position: sticky; top: 0` instead of restructuring the parent's overflow. Sticky works inside natural document scroll without affecting any other layout. Only restructure to `h-screen overflow-hidden + scrollable child` when explicitly asked for "Pipedrive-style locked viewport".
- **Rule:** When restructuring layout, prefer `h-[calc(100vh-3.5rem)] overflow-y-auto` (explicit height) over `flex-1 min-h-0 overflow-y-auto` (implicit through flex). The explicit form is bulletproof against rendering quirks where flex children don't shrink as expected.
- **Rule:** If a wrapping `<aside>` or `<div>` is given `h-screen` via a sticky parent, the inner element ALSO needs `h-full` (or `h-screen`) to actually fill the wrapper. Otherwise it collapses to content-height and leaves blank space below.

---

## 2026-05-05 — Migration applied to Railway via direct asyncpg, not alembic

- **What went wrong:** `railway run uv run alembic upgrade head` failed twice (DNS resolution from local to Railway's internal Postgres hostname; uv rebuild taking 30+ minutes per invocation on Nelson's slow filesystem).
- **Rule:** When you need to apply a single migration to Railway's Postgres and the alembic CLI is too slow/fragile, write a 10-line asyncpg script with the public URL (`DATABASE_PUBLIC_URL`). Run the `ALTER TABLE ... ADD COLUMN IF NOT EXISTS ...` directly, then `UPDATE alembic_version SET version_num = 'NNN'`. Faster and avoids the uv rebuild dance.
- **Long-term fix:** Use the entrypoint pattern (lesson above) so this never needs to be run manually again.

---

## 2026-05-03 — Module 10 Configurações da Oficina

- **What went well:** All 5 tests passed in one implementer pass. Smallest module so far — no backend work needed since PATCH /api/auth/me was already tested in Module 8.
- **Rule:** When a settings page reuses an already-tested endpoint, skip backend tests entirely — only write frontend tests covering the UI contract.

---

## 2026-05-02 — Module 9 Login/signup UI

- **What went well:** All 12 tests passed in one implementer pass. The `_auth()` dual-path pattern (localStorage for browser, `NEXT_PUBLIC_API_KEY` env var as server-side fallback) cleanly handles SSR without breaking the test environment.
- **Rule:** When migrating from env-var auth to localStorage auth in Next.js, keep the env-var as a server-side fallback in `_auth()`: `typeof window !== 'undefined' ? localStorage.getItem('mecaniko_api_key') : process.env.NEXT_PUBLIC_API_KEY`. This prevents SSR crashes while tests mock the API layer directly.
- **Rule:** Auth error objects thrown from `api.ts` must carry a `.status` field (e.g., `throw { status: res.status }`) so page components can branch on `401` vs `409` for appropriate user-facing messages.

---

## 2026-05-02 — Module 8 Oficina onboarding

- **What went well:** 403 tests passed (16 new + 387 existing) in one implementer pass. The `app.dependency_overrides[get_current_oficina]` pattern in all existing tests meant zero regressions when the real auth switched to a DB lookup.
- **What went wrong (bcrypt compat):** `passlib 1.7.4` is incompatible with `bcrypt>=4.0` — it uses a deprecated `__about__` attribute that bcrypt 4+ removed. Fix: pin `bcrypt>=3.2,<4.0` in `pyproject.toml`.
- **Rule:** When adding `passlib[bcrypt]`, always pin `bcrypt<4.0` to avoid the `AttributeError: module 'bcrypt' has no attribute '__about__'` crash on passlib 1.7.x.
- **Rule:** For DB-backed auth in FastAPI, `get_current_oficina` must accept a `session` dependency. Avoid circular imports by defining the session factory locally in `auth.py` rather than importing from `os.routes`.

---

## 2026-05-02 — Module 7 Mechanic onboarding

- **What went wrong (MagicMock truthy check):** The dashboard route used `if data.top_mecanico is not None` to guard dict access. An older test passes a `MagicMock` for `data` without setting `top_mecanico` — the auto-attribute is truthy, so the guard passed and Pydantic failed trying to coerce MagicMock fields.
- **Rule:** When a route accesses dict keys on a dataclass field, guard with `isinstance(data.field, dict)` not `is not None`. MagicMocks are truthy and will bypass `None` checks.
- **What went well:** 22 backend tests + 7 frontend tests passed in two clean implementer passes. The `top_mecanico` dict pattern (repo returns `dict | None`, route constructs Pydantic model) was the right separation.

---

## 2026-05-02 — Module 3 Parts Quotation (Mecanizou stub)

- **What went well:** All 5 FRs shipped in one pass. Backend (test-writer → implementer) and frontend (test-writer → implementer) ran sequentially — backend was clean in one shot (14/14), frontend was clean in one shot (7/7). The `CotacaoService` abstraction introduced by the test-writer (patching `mecaniko.os.routes.CotacaoService`) was a clean fit for the route handler pattern.
- **What went well (Vitest timing):** Frontend tests completed in 962ms — much faster than the 37-min suite runs. Running a single targeted test file avoids the slow import chain in test_ai.py.
- **No schema migration needed:** FR-03 ("Adicionar") reuses `POST /api/os/{os_id}/itens` unchanged. No new DB columns required for the stub implementation.
- **Rule:** When a new "Add to OS" flow reuses an existing items endpoint, do not create a duplicate route — wire the frontend button to the existing `addItem` API call via a prop callback.

---

## 2026-05-02 — Dashboard gaps (Module 6 polish)

- **What went well:** All 4 gaps closed in one pass. The two-agent parallel approach (backend implementer + frontend implementer) worked cleanly since the changes were independent.
- **What we skipped and why:** Top mechanic (no mechanics table — `mecanico_id == oficina.id` in pilot) and idle time (no scheduling data). Rule: do not build KPIs that require data structures that don't exist — mark as "deferred until mechanic onboarding module."
- **Node `Intl.NumberFormat` non-breaking space:** `pt-BR` locale emits U+00A0 between "R$" and the number. The `formatBRL` implementation replaces it with a regular space to match test expectations. If locale behavior changes across Node versions, this replace may need updating.
- **Rule:** When using `Intl.NumberFormat` for currency display, always normalize the output (replace U+00A0 with space) and test against the exact string in CI.

---

## 2026-05-02 — Module 5 WhatsApp automation

- **What went well:** All 5 FRs shipped cleanly in one pass. The implementer created a `conftest.py` with a custom `_LifespanASGITransport` to properly trigger ASGI lifespan events in tests — httpx 0.27 doesn't natively fire lifespan, so a subclass was needed. This is the correct pattern for testing FastAPI lifespan hooks.
- **Rule:** When testing FastAPI lifespan startup/shutdown, httpx `ASGITransport` does not trigger lifespan events by default. Use a subclass that calls `app.router.startup()` / `app.router.shutdown()` or use `asgi-lifespan` library. The implementer's conftest pattern is the project standard.
- **What went wrong (scheduler double-guard):** The implementer added a `if lembrete.cancelado is True: continue` guard inside `send_pending_lembretes` IN ADDITION to the `list_pending` DB filter. Both guards are correct — the DB filter is the primary gate, the in-loop guard is defensive. Keep both.
- **Rule:** Scheduler loop guards and DB query filters are not redundant — keep both. The DB filter reduces work; the in-loop guard protects against race conditions or stale cache.

---

## 2026-05-02 — Module 4 Pix+NFS-e payment loop

- **What went well:** All five FRs shipped cleanly. Backend: `TEMPLATE_PIX` in templates, `pix_copia_cola` param in `concluir()`, pix payload computed in route, nfse fields in `GET /os/{id}`. Frontend: copy button in PixModal, pago panel with NFS-e, `pago` added to `OSStatus` type.
- **What went wrong (OSStatus missing pago):** The frontend `OSStatus` type in `lib/types.ts` was missing `'pago'`, which would cause TypeScript to silently treat pago OS rows as unknown status and skip all status-conditional UI. Caught during design phase by reading the types file.
- **Rule:** After every backend status enum change, grep `frontend/lib/types.ts` for `OSStatus` and verify all enum values are present.
- **What went wrong (Vitest local timing):** Vitest takes 37+ minutes to run on this machine (2262s total for 9 tests). Monitors with 3–5 min timeouts never capture completion. Background task output files are sometimes empty because the process hasn't written yet.
- **Rule:** For frontend test gating, run `npx vitest run <specific-file>` as a background task and wait for the `completed` notification rather than using Monitor with a grep loop. Trust exit code 0 from the notification — don't wait for Monitor output.

---

## 2026-05-01 — mypy INTERNAL ERROR is transient

- **What went wrong:** `mypy src/mecaniko/` crashed with `INTERNAL ERROR` (exit 2) on one run, but re-running with `--show-traceback` produced "Success: no issues found in 33 source files". The crash was a one-off mypy 1.20.2 bug.
- **Rule:** On a mypy INTERNAL ERROR exit, re-run with `--show-traceback`. If the second run passes, treat it as clean. Only investigate further if the crash reproduces consistently.

---

## 2026-05-01 — WhatsApp Automation (Module 5)

- **What went wrong (scope):** `LembreteRevisaoTable` is passed to `build_vars` in the scheduler, but the table has `veiculo_descricao` while `build_vars` was initially written to call `_veiculo_desc(os_row)` which reads `marca`/`modelo`/`ano`. Fixed via `getattr(os_row, "veiculo_descricao", None) or _veiculo_desc(os_row)` fallback.
- **Rule:** When a helper function receives different row types (ORM table vs Pydantic model), use `getattr` with a fallback instead of assuming a fixed attribute set.

---

## 2026-05-01 — OS repository UNIQUE constraint on numero

- **What went wrong:** `OSRepository.create` generated `numero` using `COUNT(*) WHERE oficina_id = X`, but the DB constraint is `UNIQUE(numero)` globally. Two shops both get `OS-0001`, causing `IntegrityError` in tests that create OS for multiple oficinas.
- **Rule:** When a column has a global UNIQUE constraint, the value generator must use a global counter (or UUID-based). Per-partition counters require a composite unique constraint `(oficina_id, numero)` — enforce both or neither.

---

## 2026-05-01 — sse_starlette AppStatus event loop binding

- **What went wrong:** `sse_starlette.AppStatus.should_exit_event` is a class-level `asyncio.Event` created at import time. When pytest-asyncio creates a new event loop for each test, the second and third SSE tests fail with `RuntimeError: bound to a different event loop`.
- **Rule:** Add an `autouse=True` fixture in `tests/conftest.py` that resets `AppStatus.should_exit_event = asyncio.Event()` before each test. Any class-level asyncio primitives from third-party libs need this treatment.

---

## 2026-05-01 — OS Digital (Phase 4 Build)

- **What went wrong:** `tests/os/` directory name shadowed Python's stdlib `os` module. Pytest added `tests/` to `sys.path` (because `tests/__init__.py` was missing), making `tests/os/` importable as bare `os`, which conflicted with `import os`.
- **Rule:** Always create `tests/__init__.py` when any test subdirectory has the same name as a stdlib module. Alternatively, never name test subdirectories after stdlib modules.

---

## 2026-05-01 — OS Digital service tests

- **What went wrong:** The `service` pytest fixture in `test_service.py` did not inject a `whatsapp` mock, causing `test_enviar_aprovacao_calls_whatsapp` to fail with `AttributeError` because `service.whatsapp` was `None`.
- **Rule:** Every external collaborator (WhatsApp, email, HTTP client) that `__init__` accepts must be: (1) injected via constructor, (2) mocked in the test fixture. Never let it default to `None` without a test double.

---

## 2026-05-01 — pytest langsmith plugin timeout

- **What went wrong:** `langsmith` installs a pytest plugin that loads `pydantic` schemas during startup, which triggered filesystem I/O timeouts on the uv-managed Python path.
- **Rule:** Add `-p no:langsmith` (and any other non-essential pytest plugins) to `addopts` in `pyproject.toml` to prevent flaky startup failures.

---

## 2026-05-01 — accidental openai version bump

- **What went wrong:** Running `uv pip install --force-reinstall openai` to fix a filesystem timeout ignored `pyproject.toml` constraints and installed `openai==2.33.0` (breaking `httpx` compatibility). Fixed with `uv sync`.
- **Rule:** Never use `uv pip install` for packages already locked in `pyproject.toml`. Always use `uv sync` to restore the environment. Use `uv sync --reinstall-package <pkg>` to reinstall a specific locked package.

---

## 2026-05-01 — fastapi as optional dependency

- **What went wrong:** FastAPI was in `[project.optional-dependencies].frontend` but `src/mecaniko/api/main.py` (a core module) imports it unconditionally. Tests that import `app` failed with `ModuleNotFoundError: No module named 'fastapi'` on a plain `uv sync`.
- **Rule:** If any code under `src/` imports a package, that package belongs in core `dependencies`, not optional groups. Optional groups are for deployment-only extras (e.g. drivers for a specific DB).

---

## 2026-05-01 — lazy import pattern for heavy packages

- **What went wrong:** `import openai` at module level in `ai.py` caused `TimeoutError: [Errno 60]` during pytest COLLECTION (not just test execution), blocking ALL tests in the suite.
- **Rule:** Any package that may timeout on import must use the Python module `__getattr__` pattern to defer the import until first access. Tests can still patch `"module.openai.ClassName"` — `patch()` triggers `__getattr__` when entering the context manager. Function bodies must use `import pkg as _pkg` (local import) instead of referencing the module-level name. This moves any timeout from collection-time (fatal for the whole suite) to execution-time (only affects that specific test).

---

## 2026-05-01 — root .gitignore bare `lib/` rule

- **What went wrong:** Root `.gitignore` had `lib/` (Python packaging convention) which recursively matched `frontend/lib/`, silently excluding the entire typed API client from version control.
- **Rule:** In a monorepo with both Python and Node.js, scope Python-specific gitignore entries with a leading `/` (e.g. `/lib/`) to prevent them from matching frontend subdirectories.

---

## 2026-05-01 — src-layout import paths vs pytest pythonpath

- **What went wrong:** Code used `from src.mecaniko.X import Y` (namespace package style) because `pythonpath = ["."]` put the project root on sys.path. This worked for pytest but broke mypy (same file found as `src.mecaniko.X` AND `mecaniko.X` via installed editable package).
- **Rule:** Always use `from mecaniko.X import Y` (proper package imports) with `pythonpath = ["src"]`. The `src.mecaniko.*` namespace style causes mypy "found twice" errors and is not portable.

---

## 2026-05-01 — test_guardrails.py template imports not updated

- **What went wrong:** `tests/test_guardrails.py` had `from src.test_project.X import Y` — a template placeholder that sed couldn't fix (it only replaced `src.mecaniko.*`), causing collection failure.
- **Rule:** After any bulk import refactor, grep for ALL `src.` prefixes (not just `src.mecaniko`) to catch template remnants.

---

## 2026-05-01 — test_ai.py triggers slow openai+anthropic imports during execution

- **What went wrong:** `tests/os/test_ai.py` patches openai and anthropic, which triggers their lazy imports during test execution. On Nelson's slow filesystem, openai takes ~15 min and anthropic takes ~45+ min to load (hundreds of type files at 30-60s each). Running the full suite takes 2+ hours.
- **Rule:** On this machine, run the standard CI suite with `--ignore=tests/os/test_ai.py` for gate checks. Run `test_ai.py` separately when needed. Consider marking it `@pytest.mark.slow`.

---

## 2026-05-02 — Frontend PWA (Modules 1–6 + Landing)

- **What went wrong (build output capture):** Running `npm run build` via background task IDs produced empty output files. Multiple parallel builds stacked up and competed, causing `index.lock` timeouts on git operations.
- **Rule:** Never start more than one `next build` process. Kill existing builds (`pkill -f "next build"`) before retrying. For CI gate, trust GitHub Actions — local build output capture is unreliable on this machine.

- **What went wrong (qrcode format kwarg):** `build_pix_qr` called `img.save(buf, format="PNG")` — `qrcode` uses `PyPNGImage` (pure Python backend with no Pillow), which doesn't accept a `format` kwarg.
- **Rule:** When using `qrcode` without Pillow, call `img.save(buf)` with no extra arguments.

- **What went wrong (test runner assumption):** Test-writer prompt said "Jest" but the project uses Vitest. The agent correctly detected this from existing test files and switched — but the brief was wrong.
- **Rule:** Always specify "Vitest" (not Jest) in frontend test-writer prompts for this project.

- **What went wrong (route conflict):** Flat `app/os/` pages conflict with `app/(app)/os/` after adding the route group. Old pages must be deleted when moving into a group.
- **Rule:** When creating an `(app)` route group, explicitly delete the old flat pages in the same step.

---

## 2026-05-16 — Design rewrite Phase 0 (safety rails)

- **What went wrong (token drift):** `--ink-6`/`--ink-7` had three different values across `app/globals.css` (source of truth), `tailwind.config.ts` (mirror), and `primitives/README.md` (docs). Design review, Tailwind classes, and docs disagreed silently.
- **Why:** Nothing enforced parity between the CSS `:root` variables and their Tailwind mirror; the README was hand-maintained.
- **How to apply:** `globals.css :root` is the single source of truth. `tailwind.config.ts` mirrors it; the README mirrors it. `scripts/lint-design.sh` now has a token-parity check (portable, no gawk-only `match(,,arr)`) that fails CI on any tailwind↔globals mismatch. When changing a color/shadow token, change `globals.css` first, then mirror.

- **What went wrong (vitest sweeps spec files):** Adding Playwright specs under `frontend/e2e/*.spec.ts` would have broken `npm run test` — vitest's default glob is repo-wide `**/*.{test,spec}.ts`, so it would try to import `@playwright/test` and clash with vitest globals. `tsconfig.json` `include: **/*.ts` would also type-check them and fail on the missing module.
- **Why:** vitest and tsconfig both default to broad globs; a second test runner's files are not automatically isolated.
- **How to apply:** When introducing a non-vitest runner, exclude its dir in BOTH places: `test.exclude: [...configDefaults.exclude, 'e2e/**']` in `vitest.config.ts`, and add the dir to `tsconfig.json` `exclude`.

- **What went wrong (env blocker, recurring):** `uv run uvicorn …` never finished cold-start within ~15 min on Nelson's machine, so live e2e/screenshots could not run — same wall the report's author hit.
- **Why:** Known slow .venv filesystem (see project memory `feedback_filesystem_timeouts`).
- **How to apply:** Don't block a session waiting on the local stack. Ship e2e as runnable code + a documented manual-verification checklist; the acceptance criteria explicitly allow "tests OR documented manual verification". Also: git `index.lock` writes can time out here — retry staging in smaller batches with a longer Bash timeout.

---

## 2026-05-16 — Design rewrite Phase 1 (design-system hardening)

- **What went wrong (latent a11y bug found):** `FormField` rendered `<label>` and the control as siblings with no `htmlFor`/`id`, so the label was never programmatically associated. Screen readers and `page.getByLabel` couldn't link them, despite "every field uses FormField" being the rule.
- **Why:** the primitive looked complete but only handled layout, not association.
- **How to apply:** `FormField` now clones a single element child to inject `id` + `aria-describedby` + `aria-invalid` and sets the label's `htmlFor`. Use `Children.toArray` (NOT `Children.only` — it throws on a lone string child). Keep the no-op fallback for ≠1 child / non-element so no existing call site regresses.

- **What went wrong (would have broken `npm run test` if missed):** new primitives reference new CSS classes (`.kpi__source`, `.mk-dot*`, `.mk-action-panel`, `.kpi--link`, `.mk-pageshell__sticky`). Easy to ship the TSX without the CSS.
- **Why:** primitives that "reuse the CSS layer" still occasionally need a small new class; the dependency is invisible until render.
- **How to apply:** when a primitive needs new CSS, add it to `globals.css` under a dated, commented section in the SAME change, and document the primitive in `primitives/README.md`. globals.css is not linted (lint scans .tsx/.ts only), so there's no automated catch — it's on the author.

- **What went wrong (lint would have gone red on existing screens):** the report's Phase 1 lint rules (`rounded-xl`, page-local `INPUT/inputCls`, raw status hex) match dozens of lines in screens not yet migrated; turning them on as hard failures would break the "lint stays green" acceptance gate immediately.
- **Why:** a regression-blocking rule introduced before the cleanup it enforces will fail on the existing debt.
- **How to apply:** introduce ratchet rules with a `PENDING_FILES` allow-list filtered by fixed-string match on the `path:line:` grep prefix (paths contain `(app)`/`[id]` → use `grep -vF`, not `-E`). Each rewrite phase deletes the entries for the screens it migrates, so the rule tightens automatically. Negative-test that the filter removes *real* hits (rule is a live ratchet, not a no-op).

---

## 2026-05-16 — Design rewrite Phase 2 (revenue workflow)

- **What went wrong:** after migrating `/os/[id]` off `rounded-xl` and removing it from the lint `PENDING_FILES`, lint went red on a *code comment* that literally said "no more bespoke rounded-xl fork". The ban regex matched its own explanation.
- **Why:** `lint-design.sh` greps `.tsx/.ts` text; it can't tell code from comments. Any banned token named literally in a comment in an enforced file is a hit.
- **How to apply:** never write the banned literal (`rounded-xl`, `text-[Npx]`, legacy alias names, etc.) in comments/docstrings of linted files — describe it ("the old bespoke fork", "arbitrary px") instead. This also applies when documenting a removal.

- **What went right (keep doing):** the OS detail rewrite is the riskiest, runtime-unverifiable change in the project. Preserving EVERY handler, state shape, status branch, child-component call, and smoke-critical string verbatim — changing only presentation containers + extracting `LineItemEditor` as pure presentation driven by the page's existing state/handlers — kept behavior provably identical by inspection. When you can't run it, make the diff reviewable: structure/classes only, logic byte-identical.
- **How to apply:** for revenue-critical screens with no runtime check, split the phase — checkpoint the core (OS list + detail) on its own small commit before touching adjacent screens (customer detail, approval). Smaller diffs for riskier code.

- **What was non-obvious (Phase 2 cont.):** the banned hand-rolled modal pattern `fixed inset-0 z-50 bg-black/40` (NewClienteModal) is documented as a "banned alternative" in primitives/README.md but is NOT enforced by `lint-design.sh` — no rule matches it. Same for hand-rolled `<form>`/card structures.
- **Why:** the lint catches token/class regressions, not structural primitive-bypass; a screen can be lint-green and still fork the modal/card system.
- **How to apply:** primitive adoption (Modal/FormField/SettingsCard) is a per-screen manual audit during its rewrite phase, not something CI guarantees. When migrating a screen, grep it for `fixed inset-0`, `bg-black/`, hand-rolled `<label>`+`<input>` pairs, and replace with `Modal`/`FormField` even though lint won't flag them.

---

## 2026-05-17 — Design rewrite Phase 3 (daily operations)

- **Judgment call (not a mistake — record the reasoning):** the report asked to extract CalendarGrid/CalendarSlot/AppointmentBlock from `/agenda`. I deferred it. `git log` showed `0482de1 fix(agenda): revert dynamic row height + remove maxWidth` had *just* landed — the calendar layout math was a freshly-fixed bug area. The file is 646 lines of unverifiable (no local runtime) calendar math, already on the design system (Modal/Button/FormField/Confirm/EmptyState), with no lint debt.
- **Why defer:** a pure component-extraction that must keep markup/math byte-identical is highest-risk exactly where a regression was just fixed, for marginal gain. The report itself says "keep the current model" for agenda.
- **How to apply:** before rewriting a screen, `git log -- <file>` it. If a fix/revert landed in the last few commits in the exact area the rewrite would touch, and you cannot run the app, prefer a documented deferral over re-litigating a just-closed bug. Distinguish report *directions* ("extract X") from report *hard acceptance* ("keep functionality identical / keep the model") — when they conflict on unverifiable code, acceptance wins.

- **What was non-obvious:** smoke tests pin user-visible strings AND aria-labels across BOTH desktop and mobile branches. Estoque's `getByRole('button',{name:'Adicionar 1'})` resolves to the *desktop* control at the 1440 Playwright viewport (mobile branch is `md:hidden` → out of the a11y tree). When extracting a shared control (`StockAdjuster`), the aria-labels must stay identical in both size variants, and the desktop delete must keep the exact `aria-label="Apagar"` (the bare-string match the spec uses before the Confirm dialog's "Apagar").
- **How to apply:** when extracting a primitive used in responsive-twin branches, grep the e2e spec for every `getByRole`/`getByPlaceholder`/`getByText` touching that screen and preserve those strings in *every* branch the primitive renders.

---

## 2026-05-17 — Design rewrite Phase 4 (money / admin)

- **Judgment call (documented, not skipped):** the report asked to split `/configuracoes` (2,581 lines) into per-tab modules + wrap in SettingsSection/SettingsCard. I did only the safe slice — replaced the `INPUT`/`LABEL` className fork (65 uses) with the canonical `.input`/`.field__label` classes and the one `rounded-xl` with a token (pure className swap, zero logic) — and deferred the structural module-split.
- **Why:** the report's own "Do Not Do" calls Configuracoes "not the revenue-critical path" and de-prioritizes it; a file-split that must keep behavior identical genuinely needs runtime verification, which isn't available here. The de-fork alone clears the lint debt and the report's primary complaint ("raw INPUT, repeated labels").
- **How to apply:** separate a screen's *lint/fork debt* (mechanical, safe to clear blind) from its *structural redesign* (needs a runtime). Clear the debt now; defer the redesign with rationale. A className-only swap to an existing equivalent class is the lowest-risk migration and is always worth doing.

- **What was non-obvious (money parsing):** Caixa's submit does `parseFloat(valor)` on a raw numeric `<input type=number>`. Swapping in the `MoneyInput` primitive (masks to "1.234,56") would make `parseFloat` return `1.234` — a silent money-corruption bug NOT caught by the smoke test (it asserts the row label, not the amount).
- **Why:** masked-input primitives change the value *format*; any consumer that parses the raw value must change its parser in lockstep.
- **How to apply:** before adopting `MoneyInput`/`PhoneInput`/etc. on an existing form, trace what reads the value. If a parser/`Number()`/`parseFloat` depends on the old format and you can't run the app, keep the existing input inside a `FormField` (gets the label/a11y win) and defer the mask swap. Never trade a verifiable numeric contract for cosmetics on unrunnable code.

---

## 2026-05-17 — Design rewrite Phase 5 (landing / conversion)

- **Judgment boundary (record the reasoning):** the audit flagged "trust-sensitive claims." I split them in two: (1) unambiguous *integrity* violations — a hardcoded fake live counter (`FOUNDER_REMAINING = 27 // TODO`) presented as real scarcity, an unverified stat ("30 horas/mês") stated as fact, mock dashboard numbers shown as real — fixed in code; (2) *positioning/GTM* claims (competitive "8 min" table, FAQ copy, real media, consented testimonials) — flagged in `tasks/landing-copy-review.md` for Nelson, not silently rewritten.
- **Why:** marketing voice/positioning is the owner's call; code-quality work shouldn't quietly restate the product's go-to-market. But a fabricated live number with a `TODO` is not a positioning choice — it's a defect.
- **How to apply:** when an audit says "soften claims," fix only what is provably false-as-presented; punchlist the rest with the file:line and the decision needed. Distinguish "this asserts a fake fact" (fix) from "this is an aggressive but ownable claim" (ask).

- **What was non-obvious:** softening one instance of a repeated claim makes the site self-contradict. The "8 minutos" claim lived in 5 files; fixing only the Hero would leave Features/Compare/FAQ louder than the hero. I aligned the *parallel prominent* surface (Features Pillars card) for consistency and punchlisted the rest, rather than either gutting all 5 (overreach) or fixing one (contradiction).
- **How to apply:** grep the whole surface for a flagged claim before editing; fix the prominent parallel instances together for consistency, punchlist the positioning-laden ones (comparison tables, FAQ) as a set.

---

## 2026-05-17 — Visual redesign rode on the refactor (the payoff)

- **What worked:** a full-app visual reskin ("Clean Operational") was a 3-file token change (`globals.css :root` + `tailwind.config.ts` mirror + README), zero screen/component files touched, lint + token-parity green, behavior untouched. Proof the Phase-1 "consolidate onto tokens + primitives" investment was worth it.
- **Why:** every screen had been routed through `var(--…)` tokens and shared component classes (`.card`/`.btn`/`.input`/`.list`/`.kpi`/…). One styling surface ⇒ one place to restyle.
- **How to apply:** when a stakeholder says "looks the same" after a refactor, that's the *enabler* talking, not wasted work — the next visual ask is now cheap. Sell the refactor as "the redesign is now a token edit." And always update all three token sources together (globals = source of truth, tailwind mirror, README doc) or the parity lint (rightly) fails.

---

## 2026-05-18 — The redesign's *structural* changes weren't free (the bill)

- **What was non-obvious:** the same "Clean Operational" redesign that was a clean 3-file token edit *also* rewrote the app-shell from document-scroll (`.content{flex:1}`) to a fixed-viewport CSS grid — and that part shipped two regressions lint/tsc/smoke all passed over: (1) `.app-shell--desktop` had `display:grid;height:100%` with **no `grid-template-rows`**, so on any page taller than the viewport the implicit `auto` row grew to content height, `.app-main`'s `flex:1` never got a bound, and `overflow:hidden` clipped everything below the fold — *no page scrolled*. (2) `.input{padding:0 12px}` (plain CSS after `@tailwind utilities`) silently beats the `SearchInput` primitive's Tailwind `pl-9` at equal specificity, so the search icon sat on top of the placeholder in every primitive-based search bar.
- **Why:** token-parity / design-lint / typecheck verify *tokens and class hygiene*, not *layout behavior*. Grid row sizing, `overflow` containment, and class-vs-utility cascade order are invisible to all of them and to a smoke test that asserts labels. The earlier "redesign is just a token edit" payoff is true only for the *reskin*; structural CSS (grid/flex/overflow/padding shorthand) is exactly where green checks lie.
- **How to apply:** treat a redesign as two diffs with different risk: the token reskin (safe, lint-covered) and any shell/layout structural change (needs a runtime — scroll a long page, tab through search). When adding a utility to a component class (`className="input pl-9"`), check whether the component class sets that property as a *shorthand* (`padding:` resets `padding-left`) defined after `@tailwind utilities`; if so the utility is dead — add a `--modifier` after the base rule instead of trusting Tailwind to win.

---

## 2026-05-18 — Merged to a deploying branch without running `next build`

- **What happened:** a pre-existing branch commit (`a929d1c` "feat: redesign") had truncated `app/(app)/clientes/[id]/page.tsx` to **0 bytes**. It was merged to `main` and broke the Vercel deploy (`next build` → "File … is not a module"). `scripts/lint-design.sh` passed (it checks tokens, not file integrity), `tsc --noEmit` *looked* noisy only with unrelated pre-existing `__tests__` errors, and I had explicitly flagged "didn't run `npm run build`" — then merged anyway.
- **Why it slipped:** **CI (`ci.yml`) never ran the production build** — only ruff/mypy/pytest/vitest/design-lint. An empty or broken *route* file is invisible to all of those (it's not imported by tests; `tsc` errors there are drowned by pre-existing test-file noise; design-lint is class-name hygiene). Only Vercel ran `next build`, so Vercel was the first thing to fail — i.e. production was the test environment.
- **How to apply:**
  1. **Never merge a multi-file change into a branch that auto-deploys without running the deploy's build locally first** (`next build`, not `tsc`/lint/`dev`). If you catch yourself writing "I did not run the build" before a merge — stop and run it.
  2. CI must run what the deploy runs. Added a `Frontend build` step to `ci.yml` (2026-05-18) so this class of failure is caught in PRs, not on `main`. When you add a new deploy-time check (build, migration, etc.), mirror it in CI in the same change.
  3. Empty/truncated files survive most gates. After a large merge, `git diff --name-only BASE HEAD | while read f; do [ -f "$f" ] && [ ! -s "$f" ] && echo "EMPTY $f"; done` (excluding intentional `__init__.py`/`py.typed`).
  4. `tsc --noEmit` over the whole repo is *stricter* than `next build` (build only type-checks its graph, not `__tests__`). Don't read repo-wide `tsc` test-file noise as a build blocker — and don't let it hide a real route-file error either. Filter to non-test paths to judge build health.

---

## 2026-08 — An operable kanban can't ignore the state machine's shape

- **What was non-obvious:** the read-only board grouped statuses into 4 tidy columns, but the OS lifecycle is a *partial, client-gated* state machine: the only shop-triggerable transitions are single-step endpoints (`enviarAprovacao`, `iniciarOS`, `concluirOS`, `pagarOS`), and one step — `aguardando_aprovacao → aprovada` — happens on the customer's approval link, not in the app at all. A naive "drop card anywhere → set status" board would fabricate transitions that no endpoint can perform (and silently imply the shop can approve on the customer's behalf).
- **Why:** columns that merge multiple statuses (`[aprovada, em_andamento]`, `[concluida, pago]`) hide which drags are legal. Drag UIs invite *any* move; the domain allows only a few.
- **How to apply:** model the board as **one column per lifecycle stage** so each forward drag maps 1:1 to exactly one real endpoint, and put the legality in a **pure function** (`kanbanTransition(status, targetColumn) → {ok, action, optimisticStatus} | {ok:false, reason}`) that the component calls — so it's unit-testable without simulating drag events (dnd-kit drag simulation in jsdom is unreliable; test the brain, not the gesture). Reject client-gated and backward drags with a customer-facing reason instead of pretending they worked. Optimism belongs on the drop: move immediately, roll back + `toast.error` on failure.

---

## 2026-08 — `next build` type-checks app code; `tsc --noEmit` also checks tests — and forks can inherit each other's masked errors

- **What happened:** building Phase 3 on the Phase 2 branch, `tsc` surfaced 3 production errors (`<Icon size={13}/18}` off the `IconSize` union in layout/CommandSearch/Sidebar) plus stale `__tests__` type errors (`ItemOS` mock missing a field; a login mock with excess props). The Phase 2 fork had reported "tsc clean" but had **held its final tsc for a backend run and never completed it**, so those slipped onto the base I inherited.
- **Why:** the CI gate is `next build` (types the app graph only) + vitest (no types) + design-lint. Test-file type errors block *nothing* in CI, so they accumulate silently; a fork that skips its final tsc ships production type errors that only the *next* fork discovers.
- **How to apply:** (1) a fork's last verification step must actually finish before it reports — "held for X" is not "passed." (2) When you inherit a branch, run `tsc` early and split the output: `grep -v __tests__` is your real build-health signal (fix those; they block `next build`), test-file errors are pre-existing debt to note, not necessarily fix. (3) `<Icon>`'s `size` is a closed union (12/14/16/20/24) — don't reach for 11/13/18.

## 2026-08 — the Modal primitive's title is a labelled div, not a heading

- **What happened:** migrating PedirModal (CotacaoPanel) from a hand-rolled `<h2>Pedir peça</h2>` modal to the `<Modal>` primitive broke `CotacaoPanel.test` — it asserted `getByRole('heading', { name: /pedir peça/i })`, but `<Modal>` renders its title as `<div className="modal__title" id=…>` wired to the dialog via `aria-labelledby`, so there is no heading node.
- **Why:** `<Modal>` deliberately exposes the title as the dialog's *accessible name* (aria-labelledby), which is the correct a11y contract for a dialog — the title need not be an `<hN>`.
- **How to apply:** when a component uses `<Modal>`/`<Drawer>`, assert the overlay by its accessible name — `getByRole('dialog', { name: /…/i })` — not by a heading role. Same for `<Drawer>`. This also verifies the labelling wiring, which a heading query would not.

## 2026-08-01 — Internal redesign (Phases 0–7)

**Why:** The May design system had good tokens but no component substrate;
the app read as a side project (fake interactivity, sibling divergence,
mobile gaps). Full rewrite of everything but the landing page.

**How to apply:**
- Pages compose primitives; the design-lint ratchet is now **fully closed**
  (no per-file allow-list) — rounded-xl, page-local input forks, and raw
  status hex are forbidden repo-wide. Add a primitive, don't fork a page.
- One `Tone` union (`neutral|info|success|warn|danger`) for every stateful
  primitive; one `<Icon>` (lucide) for every non-brand glyph; one formatter
  set in `Design` (fmtBR/fmtDateBR/parseBRMoney/osStatusLabel).
- New deps are load-bearing: lucide-react, @radix-ui/*, cmdk, tailwind-variants,
  @dnd-kit/*.
- **Verify forks yourself**: re-run tsc + full vitest (`--no-file-parallelism`)
  + lint on real HEAD before trusting any subagent's "done" — they twice
  reported green while red.
- Backend has 39 pre-existing test failures (dependency drift) unrelated to
  this work — separate task; see temp/design-redesign-2026-07-30-COMPLETE.md.

---

## 2026-07-14 — Security hardening pass (audit follow-up)

- **A rate limiter keyed on the leftmost `X-Forwarded-For` is decorative, not protective.** `rate_limit.py` took `xff.split(",")[0]` and the comment called it "the real client" — but a proxy *appends* to XFF, so the leftmost hop is fully attacker-supplied. `X-Forwarded-For: <random>` per request minted a fresh bucket and nullified every login/forgot brute-force limit. **Why:** the header looks authoritative but its left side is client input. **How to apply:** trust only the hop *your own* infra appended — rightmost entry for a single proxy (Railway), or `CF-Connecting-IP` behind Cloudflare. Clamp the index so a short/forged header can't over-index. Never key throttling on a value the client can set.

- **Dual credential tables + a write to the wrong one = a silently ineffective password change.** Post-migration-015, `login()` authenticates against `usuarios.senha_hash` first, but `change_password` verified and wrote `oficinas.senha_hash`. For every backfilled account the new password never applied and the old one kept working — a security control (rotation after compromise) that silently did nothing. **Why:** the read path and write path targeted different tables; both "worked" in isolation. **How to apply:** when auth has a primary + legacy fallback table, every credential *write* must land on the same row the *read* checks first. A repo-mock unit test misses this — assert the write hits the `usuarios` repo specifically.

- **A return value that means "success" in the stub and "failure" in the real client is a data-loss trap.** `LoggingWhatsAppClient.send_template` returned `None` on success; `TwilioWhatsAppClient` returned `None` on failure (after retries). The scheduler treated the send as done regardless, so genuinely-failed reminders were marked `enviado=True` and never retried. A test even *encoded* the buggy behavior (`side_effect=[Exception, None]` → expect marked sent). **Why:** `None` was overloaded. **How to apply:** make success unambiguous — stub returns a truthy sentinel SID, real client returns SID on success / `None` on failure; callers gate on truthiness. When you fix a swallowed-failure bug, check whether an existing test asserts the *wrong* behavior and correct it.

- **Per-endpoint upload size checks fire too late to stop the DoS.** `len(await file.read()) > MAX` runs *after* Starlette has already parsed and spooled the whole multipart body to disk — the multi-GB exhaustion already happened. **How to apply:** cap the body at the ASGI layer (reject on `Content-Length`, and count streamed bytes → `http.disconnect` for chunked/lying bodies) *before* parsing. Keep the per-endpoint checks for the precise friendly limits; the ASGI cap is the coarse backstop.

- **Dead code can still be a live backdoor.** `seed_pilot_oficina` (hardcoded `api_key="pilot-secret-key"`, password `"senhavalida"`) had zero callers — but one accidental prod run would have created an admin backdoor, and the frontend shipped the same literal as a bundle fallback. **How to apply:** treat a committed known-credential as a finding even when "it's never called." Delete it; if a seed is genuinely needed, generate a random key and guard on `not is_production`.

---

## 2026-07-14 — Hashing API keys at rest (M-3)

- **Hashing a credential at rest forces a session-model decision — surface it before coding.** The `api_key` was a static per-user key that `login` returned every time, which is *why* the same user could be logged in on multiple devices (shared static key). Once you store only a digest, `login` can no longer hand back a reusable key — you must either rotate on login (single active session) or add a sessions/token table. That's a product-behavior choice, not a mechanical one; I asked before building. **How to apply:** when making a returned-at-login credential opaque/hashed, decide the multi-device story first (rotation vs sessions table) — it changes the schema and the UX.

- **Dual credential storage creates a shadow credential that rotation misses.** Signup mirrored the same key onto BOTH `usuarios.api_key` and `oficinas.api_key` (the legacy fallback path auth still accepts). Rotating only the `usuarios` row left the old key working via the `oficinas` legacy lookup — an integration test caught it (the pre-rotation key still returned 200). **How to apply:** if auth accepts a credential from more than one row/table, every rotation/revocation must invalidate *all* of them. Test "old credential no longer works," not just "new credential works."

- **The column was `String(36)` but a SHA-256 hex digest is 64 chars — and SQLite hid it.** Tests passed on SQLite (which ignores `VARCHAR` length); Postgres would have rejected the 64-char value at runtime. The migration must widen the column, and `ALTER COLUMN TYPE` isn't supported on SQLite — gate it `if bind.dialect.name != "sqlite"`. **How to apply:** when a column's stored format changes width, check the declared length AND remember SQLite won't enforce it, so a green local test suite is not proof the Postgres prod path works.

- **slowapi's limiter is a session-wide in-memory singleton — tests leak rate-limit budget across the whole run.** New tests that hit `/signup` a few times pushed the shared `5/minute` (keyed by `127.0.0.1`) over the edge, so *later, unrelated* signup tests got 429 — but only in the full run, not in isolation. Looked exactly like state pollution. **How to apply:** a test that exercises a rate-limited endpoint must not consume the shared budget — set `limiter.enabled = False` (save/restore) in the fixture. When tests pass alone but fail in the full suite with no obvious shared state, suspect the rate limiter before chasing DI/ORM ghosts.
