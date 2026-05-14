# Backend endpoints with no frontend UI

Found during the 2026-05-13 audit pass. Each one is a fully-implemented
backend feature (route + repo + tests) that ships in every deploy but
has no UI to invoke it. Either build the screen or delete the route
when you're sure the feature isn't coming back.

Listed in rough product-value order.

---

## 1. Multi-oficina membership admin — ✅ shipped 2026-05-14

**Routes**
- `GET /api/oficinas/memberships` — list everyone with access to the
  current oficina (added today). Returns `MemberEntry[]` with
  `is_primary` to distinguish users created here from invited guests.
- `POST /api/oficinas/memberships` — admin grants existing user
  (by email) access.
- `DELETE /api/oficinas/memberships/{user_id}` — admin revokes.

**Shipped**
- Backend: new `GET /api/oficinas/memberships` endpoint + `MemberEntry`
  response model. Joins memberships with `usuarios` to surface
  nome/email/role + `is_primary` flag.
- Frontend api.ts: `listarMembros`, `adicionarMembro`, `removerMembro`
  wrappers. (`adicionarMembro` / `removerMembro` had been deleted as
  orphans 2026-05-12 — re-added now that the UI ships with them.)
- UsuariosTab: new "Convidados de outras oficinas" section below the
  main user table. Shows the `is_primary=false` slice. Empty state
  explains the feature. "+ Adicionar membro" button opens a modal
  asking email + role.
- `AddGuestModal` (built on the Modal primitive): email + role select,
  proper error display (404 "user not found" / 409 "already a member"
  come through with their backend message). Form resets per open.
- Remove uses the same `useConfirm()` flow as the rest of EquipeTab.

**Closed.**

---

## 2. Admin-reset another user's password — ✅ shipped 2026-05-14

**Route**
- `POST /api/users/{user_id}/password` — set password for any user
  in the current oficina (admin only). Body: `{ nova_senha }`.

**Shipped**
- UsuariosTab row gets a "Definir senha" button between "Nova chave"
  and the delete trash icon.
- `ResetPasswordModal` (Modal-based primitive) takes new password +
  confirm, validates min 6 chars + match, POSTs, toasts success and
  closes. Form resets when the modal opens for a new target.
- `resetarSenhaUsuario` wrapper re-added to api.ts now that there's
  a real consumer (it was deleted in 476c4d6 when it was orphaned).

**Bonus catches:** the existing `regen()` and `remove()` handlers in
UsuariosTab were using bare `confirm()` (slipped past the v1 lint
regex which only caught `window.confirm`). Migrated both to
`useConfirm()`. Found a 3rd offender in `components/os/FotoUpload.tsx`
that nothing in the audit had flagged. Tightened the design lint
regex to match the native API signature (`(confirm|prompt|alert)\(`
followed by a string literal) so future regressions can't sneak in
by dropping the `window.` prefix.

**Closed.**

---

## 3. Vehicle history by license plate

**Route**
- `GET /api/veiculos/{placa}` — vehicle + cliente + last 5 OS for a
  given placa. Returns 404 if no vehicle with that placa exists in
  the current oficina.

**Shipped 2026-05-13**
- ✅ /os/novo autofill: 400ms-debounced placa lookup. On hit, marca/
  modelo/ano/cor + nome/telefone of the cliente are filled (only when
  empty — never trample what the user is typing). A "Veículo conhecido"
  badge appears with the prior-OS count + last-visit date.
- ✅ /os/[id] "Histórico do veículo" card: fetches by placa on mount,
  filters out the current OS, shows up to 5 prior OS as clickable rows
  (numero · StatusBadge · descricao · date · total). Card hides when
  the vehicle has no prior visits (no empty-state clutter for first-
  time vehicles).

**Closed.**

---

## What NOT to do

- **Don't delete the backend routes** without confirming the feature
  is cancelled. They have tests; they're tenant-scoped per the
  2026-05-12 IDOR fix; they cost zero at runtime. Re-deriving them
  later would mean rebuilding the validators, repo methods, tests, and
  Pydantic models.
- **Don't add the api.ts wrappers without the screens.** That was the
  pre-2026-05-13 mistake — wrappers existed for code that didn't, so
  contributors assumed the features shipped. Build screen → wrapper
  → ship together.
