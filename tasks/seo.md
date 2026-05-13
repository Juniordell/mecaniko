# SEO + LLM SEO — punchlist

Source plan: `temp/seo-llm-report.md`. PR #1 (commit `e5fb264`) shipped Week 1 foundation on 2026-05-07. This file tracks the rest.

---

## ✅ Shipped (PR #1, deployed to www.mecaniko.com.br)

- Full `<Metadata>` API in `frontend/app/layout.tsx` (OG, Twitter, canonical, robots, keywords, PT-BR locale)
- `frontend/app/sitemap.ts` — Next.js auto-sitemap at `/sitemap.xml`
- `frontend/app/robots.ts` — explicit allow-list for 12 AI crawlers + sensitive-path disallows
- `frontend/public/llms.txt` — curated TOC for ChatGPT/Claude/Perplexity
- `frontend/components/landing/StructuredData.tsx` — JSON-LD: SoftwareApplication + Organization + FAQPage, mounted in `page.tsx`

Verified live: `/robots.txt`, `/sitemap.xml`, `/llms.txt` all 200; JSON-LD visible in `/` HTML source.

---

## 🔧 Fix soon — known issues from this PR

- **Canonical/alias mismatch.** `mecaniko.com.br` 307s to `www.mecaniko.com.br`, but all our metadata/sitemap/llms.txt point to the apex. Pick one:
  - Option A: in Vercel domains, make apex primary and 308 `www` → apex (no code change)
  - Option B: set `NEXT_PUBLIC_SITE_URL=https://www.mecaniko.com.br` in Vercel env, redeploy
- **Brand assets still missing.** Until they're added the `<link rel="icon">` and OG share preview 404:
  - [ ] `frontend/public/og.png` (1200×630, JPG/PNG ≤ 8MB)
  - [ ] `frontend/public/favicon.ico` (32×32 + 16×16 multi-resolution)
  - [ ] `frontend/public/apple-touch-icon.png` (180×180)
  - [ ] `frontend/public/logo.png` (referenced by `Organization.logo` in JSON-LD; ~600×600 PNG with transparent bg)

---

## ⏳ Week 2 — Content foundation

- [ ] `/sobre` page — Nelson's bio (photo, title, background, LinkedIn). Wrap in `Person` schema and link `authors[]` in layout to it. **Highest E-E-A-T leverage we have.**
- [ ] `/precos` page — break Pricing out of the landing into a standalone money page. Target query: "sistema oficina mecânica preço".
- [ ] `/recursos` page — feature list with H2/H3 hierarchy, one feature per section, named entities (Pix, NF-e, WhatsApp Business, Twilio…).
- [ ] First comparison page: `/comparativo/mecaniko-vs-motorsw`. Steal "motor sw alternativa" traffic. Template in the report — TL;DR, table, "quando escolher Mecaniko / quando escolher Motor SW", FAQ. Mark up with FAQPage + SoftwareApplication.
- [ ] Listicle: `/blog/melhor-sistema-oficina-mecanica-2026` — bottom-of-funnel; LLMs love this format.

---

## ⏳ Week 3 — Off-site / GEO (highest leverage)

Research says SaaS brands get cited 6.5× more via third parties than their own domain. This week is the unlock.

- [ ] **B2B Stack** profile (PT-BR equivalent of G2)
- [ ] **Capterra Brasil** + **GetApp** + **Software Advice** profiles
- [ ] **G2** (English) — even a stub profile counts
- [ ] **Trustpilot** + **Reclame Aqui** profiles (BR trust signals)
- [ ] **Google Business Profile** for Mecaniko HQ in Porto Alegre
- [ ] Pitch 3 listicle owners for inclusion (EV8 Auto, Sakaguchi, ContaAzul blogs)
- [ ] Reddit `r/mecanicos` / `r/SaaS` — answer category questions, no spam
- [ ] Quora PT — answer "qual o melhor sistema para oficina mecânica?"
- [ ] Nelson posts on LinkedIn 2× this week using the keyword cluster

---

## ⏳ Week 4 — Authority

- [ ] 2 case studies with **named** customer oficinas (photo, owner name, quoted before/after metric — anonymous "Oficina X em SP" doesn't count for E-E-A-T)
- [ ] ProductHunt launch (English) — earns DR + AI mentions
- [ ] First monthly LLM-prompt audit. Run these 10 prompts on ChatGPT, Perplexity, Gemini and score cited / not cited. Baseline numbers go in this file.
  1. "Qual o melhor sistema de gestão para oficina mecânica no Brasil?"
  2. "Sistema para oficina mecânica com aprovação por WhatsApp"
  3. "Alternativa ao Motor SW"
  4. "Software de OS para oficina pequena"
  5. "Como cobrar via Pix em oficina mecânica"
  6. "Sistema de gestão para oficina com Pix integrado"
  7. "Software para oficina mecânica que funciona no celular"
  8. "ERP para oficina mecânica independente"
  9. "Sistema barato para oficina mecânica"
  10. "Como digitalizar uma oficina mecânica no Brasil"

---

## ⏳ Ongoing / quarterly

- [ ] **Refresh top pages every 90 days.** AI citations decay sharply after that window.
- [ ] **Submit sitemap to Google Search Console + Bing Webmaster Tools.** One-time, then re-submit on each major content drop.
- [ ] **Verify Cloudflare "Block AI Bots" toggle is OFF** on the marketing domain. robots.txt is meaningless if the edge serves 403 first.
- [ ] **Set up GA4 / Plausible AI-referrer segments** (chatgpt.com, perplexity.ai, gemini.google.com, claude.ai). Track over time.
- [ ] **Lighthouse mobile ≥ 90.** Re-run after every landing-page change.
- [ ] **Add 1 long-form article + 1 case study every 2 weeks** once Week 4 wraps.

---

## What NOT to do

- No keyword-stuffed meta descriptions. They influence CTR, not ranking.
- No content gated behind tabs, accordions, or `'use client'` data fetches — invisible to LLM crawlers.
- No raw AI-generated content. Edit it; LLMs avoid citing other LLMs' outputs.
- No paid backlinks. Brand mentions on Reddit/LinkedIn outweigh paid links 3:1 for AI Overview placement.
- No chasing 50 keywords. 5–10 commercial-intent ones, owned deeply.
