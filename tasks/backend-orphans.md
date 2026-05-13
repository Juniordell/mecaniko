# Backend endpoints with no frontend UI

Found during the 2026-05-13 audit pass. Each one is a fully-implemented
backend feature (route + repo + tests) that ships in every deploy but
has no UI to invoke it. Either build the screen or delete the route
when you're sure the feature isn't coming back.

Listed in rough product-value order.

---

## 1. Multi-oficina membership admin

**Routes**
- `POST /api/oficinas/memberships` — add a user to the current oficina
  with a role (admin/gerente/recepcao/mecanico). Body: `{ email, role }`.
- `DELETE /api/oficinas/memberships/{user_id}` — remove a user from
  the current oficina.

**What it does today**
The backend supports the cross-oficina case fully — a single `usuarios`
row can belong to N oficinas via the `memberships` table, and the
sidebar already shows the workshop switcher when a user has >1
membership (uses `GET /api/oficinas/me`). What's missing is the admin
screen to add or remove members from outside the new-signup flow.

**Reason it matters**
Multi-location chains (anyone who runs >1 oficina) need a way to share
team members across locations. Today the workaround is to sign up each
oficina separately with the same email + same password and hope nobody
notices the gap.

**UI shape**
Configurações → Equipe gets a "Adicionar membro de outra oficina"
button. Modal asks for email + role. POST. List existing memberships
inline with a remove button next to each.

**Est. effort:** ~2-3h (form + table + cache invalidation).

---

## 2. Admin-reset another user's password

**Route**
- `POST /api/users/{user_id}/password` — set password for any user
  in the current oficina (admin only). Body: `{ nova_senha }`.

**What it does today**
Nothing in the UI — only the user-self-service password reset
(`POST /api/auth/me/password` from ContaTab) and the regenerate-API-key
flow (`POST /api/users/{user_id}/regenerate-key`, wired in EquipeTab).

**Reason it matters**
When a mecânico forgets their password and the admin needs to bail
them out, today the admin has to: (a) walk them through the
`/esqueci-senha` Resend-email flow, or (b) regenerate the API key
(which logs out the user but doesn't set a known password). A "set
new password for this user" button would close that gap.

**UI shape**
EquipeTab row gets a "Definir nova senha" menu item next to
"Regenerar chave". Modal asks for new password + confirm. POST.

**Est. effort:** ~1h.

---

## 3. Vehicle history by license plate

**Route**
- `GET /api/veiculos/{placa}` — vehicle + cliente + last 5 OS for a
  given placa. Returns 404 if no vehicle with that placa exists in
  the current oficina.

**What it does today**
Backend computes the vehicle's last visit, last 5 OS, the cliente that
owns it. Frontend doesn't call it — `/os/novo` has a comment saying
"marca/modelo é preenchida automaticamente" but the actual code just
takes the user-typed values.

**Reason it matters**
Two real UX wins:
1. **Autofill on OS new** — type the placa, marca/modelo/ano pop in
   from the last time this vehicle visited. Saves 30 seconds per OS
   for repeat customers.
2. **OS detail "histórico" panel** — show "este veículo já passou
   3 vezes por aqui, última em mar/2026 com R$ 480". Real
   conversation-starter for the mecânico when calling the customer.

**UI shape**
- /os/novo: debounce placa input, on hit prefill marca/modelo/ano + show
  "veículo conhecido — última visita {date}".
- /os/[id]: small "Histórico do veículo" card showing prior OS count
  + last visit date, with link to filtered /os list.

**Est. effort:** ~2-3h.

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
