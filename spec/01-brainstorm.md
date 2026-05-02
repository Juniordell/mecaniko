# Phase 1 — Brainstorm
> Sources: `context/mecaniko_brand_book_v1.1.pdf` + `context/oficina_mecanica_estrategico.docx`
> Author: Nelson Dell · April 2026

## Problem

Between 70,000 and 118,000 formal independent auto repair shops operate in Brazil. Almost none of them are run like a business. The average shop owner manages operations through a physical notebook, a spreadsheet nobody updates, and WhatsApp — while the automotive aftermarket moves R$250 billion per year and the average vehicle age reaches 11 years 2 months, driving maintenance demand higher every year. Existing software (Ultracar, Onmotor, Oficina Integrada) is either a legacy ERP priced and designed for dealerships, or a modern tool that misses the primary relationship channel — WhatsApp. The result: independent shop owners lose 8–15% of monthly revenue to invisible inefficiencies (wrong supplier pricing, undocumented rework, ghost clients, no return follow-up), while their end clients receive no professional communication, no digital invoice, and no vehicle history. Mecaniko is the operating system that makes an independent shop operate like a professional network — without betraying the character of a family business. It wins on three things no competitor offers together: WhatsApp as the primary channel (not a complement), AI for technical content generation, and a UX that both a 55-year-old owner and his 30-year-old son can use without training.

## Who uses this

- **The Veteran Owner (45–60 y/o):** needs to see one number on his phone that tells him how the month is going, because he has been fooled by ERP resellers twice and will never open a laptop. He is convinced by the number he never managed to measure, not by feature lists.
- **The Young Partner / Son (25–40 y/o):** needs to professionalise what the father built on intuition and show the business without shame at a bank meeting. He is the translator. You sell to him, but you must also convince the veteran.
- **The Mechanic (20–50 y/o):** needs to capture a job on his own cellphone — photo + voice note — and generate a quote without switching tools or typing a repair report from scratch.
- **The End Client (vehicle owner):** needs a professional quote by WhatsApp before approving the job, status updates without having to call, easy Pix payment, and the vehicle history when they return for the next service.

## Success criteria

- [ ] A shop owner can open a new OS (service order), photograph the problem, describe by voice, and send a WhatsApp approval link to the client — all in under 30 minutes (vs. 2 days today)
- [ ] 90-day client return rate is visible on the dashboard (baseline: not tracked by any current shop)
- [ ] Part quotation from 3+ suppliers is completed in 1 click via Mecanizou integration, saving 30–60 min/OS and 5–10% average part cost
- [ ] Dynamic Pix is generated per OS; payment is confirmed via webhook; NFS-e is issued automatically — zero manual invoice steps
- [ ] WhatsApp templates fire automatically at: arrival confirmation, diagnosis start, part ordered, ready for pickup, payment confirmed, 30/60/90-day maintenance reminders
- [ ] Business dashboard shows 5 KPIs: gross revenue vs. last month, average ticket per OS, 90-day return rate, top 5 mechanics by revenue, average vehicle idle time
- [ ] Pilot: 5 shops in Porto Alegre at R$0 for 90 days of intensive feedback
- [ ] Founder batch: 30 shops at R$197/month = R$6k MRR by month 9
- [ ] Scale target: 200 shops = R$80–120k MRR by month 18

## Constraints

- **Mobile-first, always:** the veteran owner's entire computing life is his cellphone. Every critical flow must be completable on a 390px screen without a laptop.
- **WhatsApp Business API is the primary channel:** not SMS, not email. All client communication must be sent via approved WhatsApp templates.
- **Pix is the primary payment method:** dynamic Pix QR generated per OS, confirmed via bank webhook. Cards are secondary.
- **Portuguese only, BR locale:** all dates, currency (R$), and number formats follow pt-BR. No internationalisation required for MVP.
- **No blue in the UI:** brand colour rule from the brand book. Primary palette: Gunmetal #1C1F23, Accent Yellow #F2C94C, Surface Off-white #F4F3F0.
- **Inter font only:** single family, three weights (400 / 700 / 800), full pt-BR character support.
- **Sub-2s response for all interactive actions:** shop floor context, low tolerance for waiting.
- **Pilot infrastructure must cost < R$500/month:** self-hosted or entry-tier managed services during the 0–30 shop phase.
- **Stack already partially set:** Python 3.11 + FastAPI + LangChain/LangGraph + Pydantic v2 + Next.js 15 + Tailwind CSS 3. Must stay within this stack.

## Non-goals (MVP)

- Multi-currency or international markets (Brazil only)
- Native iOS/Android apps (PWA + responsive web is the MVP delivery)
- Full accounting module (CSV export to accountant is sufficient)
- Fleet management for dealerships or large chains (ICP is 3–20 bay independent shop)
- Vehicle inspection certification (DETRAN, DENATRAN compliance) — out of scope
- Parts inventory management (quotation + ordering is in scope; warehouse management is not)
- CRM with marketing automation beyond WhatsApp templates (email campaigns, ad retargeting — not MVP)
- Multi-language support
- Integration with legacy ERPs (Ultracar, Onmotor data migration)

## Six MVP modules

| # | Module | Core value |
|---|--------|-----------|
| 1 | **Digital OS** | Photo + voice → structured quote → WhatsApp approval → digital signature |
| 2 | **Client & Vehicle** | Full history per plate, 90-day return tracking |
| 3 | **Parts Quotation** | Mecanizou integration → 3+ supplier quotes → 1-click order |
| 4 | **Integrated Pix + NFS-e** | Dynamic Pix per OS + webhook confirmation + automatic invoice |
| 5 | **WhatsApp Automation** | Triggered templates for all OS lifecycle events + maintenance reminders |
| 6 | **Business Dashboard** | 5 KPIs: revenue, avg ticket, return rate, top mechanic, idle time |

## Open questions

- [ ] **WhatsApp Business API provider:** which BSP (Business Solution Provider) — Twilio, Infobip, or direct Meta Cloud API? Affects cost per message and template approval speed. Must be decided before Module 5 design.
- [ ] **Pix bank integration:** which bank/gateway provides a webhook-based dynamic Pix API with sandbox? Candidates: Sicoob, Inter, Gerencianet (Efí), Asaas. Must be decided before Module 4 design.
- [ ] **NFS-e prefeitura:** does the pilot cover Porto Alegre only (NFS-e via eNotasGW or direct POA API) or nationwide from day 1?
- [ ] **Mecanizou API:** is the integration ready for dev/sandbox access? What authentication model (OAuth, API key)?
- [ ] **AI voice transcription:** Whisper (self-hosted or OpenAI API)? Cost and latency targets?
- [ ] **Database schema ownership:** will the domain models (OS, Vehicle, Client, Mechanic, Part) live in PostgreSQL only, or is there a vector store for semantic search over vehicle/repair history?
- [ ] **Authentication:** magic link (WhatsApp OTP) for shop owners on mobile, or email/password with 2FA? The veteran persona cannot be expected to manage passwords.
- [ ] **Multi-store:** Profissional plan includes multi-store. Does the MVP schema support it from day 1 (tenant-per-shop) or is it a later migration?

## Proposed technical approach

```
┌─────────────────────────────────────────────────────────────────┐
│  Next.js 15 PWA (frontend/)                                     │
│  Tailwind CSS 3 · Inter font · Gunmetal/Yellow/Off-white        │
│  SSE streaming for real-time OS status                          │
└──────────────────────┬──────────────────────────────────────────┘
                       │ REST + SSE
┌──────────────────────▼──────────────────────────────────────────┐
│  FastAPI 0.111 (src/mecaniko/api/)                              │
│  LangGraph ReAct agent with domain tools                        │
│  Pydantic v2 schemas for every I/O                              │
│  AgentTracer + validated_invoke() on every agent call           │
└──────┬──────────────┬────────────────┬───────────────┬──────────┘
       │              │                │               │
  PostgreSQL    Mecanizou API    WhatsApp API      Pix/Efí API
  (domain data) (parts quotes)  (BSP templates)  (webhooks)
                                                        │
                                               NFS-e (eNotasGW)
```

**Domain layer:** Pydantic v2 models for `OrdemServico`, `Veiculo`, `Cliente`, `Mecanico`, `Item`, `Orcamento`, `Pagamento`. SQLAlchemy 2 async for persistence.

**Agent tools:** `buscar_historico_veiculo`, `criar_orcamento`, `cotar_pecas`, `aprovar_os`, `gerar_pix`, `enviar_whatsapp`. Each tool has a docstring in pt-BR that the agent uses for routing.

**AI layer:**
- Whisper (OpenAI API) for voice-to-text on OS creation
- Claude Sonnet 4.6 for repair description structuring and client message generation
- claude-haiku-4-5 for fast classification (repair type from description)

**TDD discipline:** every module starts with a failing test. Integration tests hit a real test database (SQLite in CI, Postgres in staging). No mocks for database logic.

---

**Gate:** Brainstorm complete. Confirm mental model → proceed to `/define` (Phase 2)
