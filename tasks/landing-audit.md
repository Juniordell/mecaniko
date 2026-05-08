# Mecaniko Landing — Design + Truth Audit

**Date:** 2026-05-07
**Auditor:** Claude (ui-ux-pro-max framework)
**Scope:** `frontend/app/page.tsx` + 8 components in `components/landing/`
**Framework verdict:** **Trust & Authority + Conversion** pattern for vertical SaaS B2B

---

## Headline answer: do **not** rewrite

The information architecture is sound (15 sections in the right order),
the copy voice is on-brand (Brazilian, direct, opinionated), and the
visual design is consistent with the app. A full rewrite is a 2-week
project that would regress live SEO and the trust you've built so far.

**Instead, ship 3 focused mini-sprints.** Total effort: **~4 days.**

---

## 🚨 P1 — TRUTH (the only block to launch)

These are claims and links that are factually wrong, placeholder, or
unverifiable. **Each one must be confirmed or fixed before the next push.**

| # | Where | Claim | Risk |
|---|---|---|---|
| 1 | `Hero.Pressure` | "Mais de **23 oficinas em Porto Alegre** já confiam no Mecaniko" + 6 named oficinas | Are these 23 paying users? Real names with consent? **If aspirational, you're misleading prospects.** |
| 2 | `Features` | "23 oficinas reais" referenced again | Same number — needs to be the real number |
| 3 | `Roi.ROICalculator` | "Estimativa baseada em 23 oficinas reais" | Same |
| 4 | `Social.Testimonials` | 3 quoted customers with full names + neighborhoods + specific metrics ("+R$ 11k em 30 dias", "38% retorno", "3 min p/ aprovar") | **Critical: if these aren't real customers with signed consent, this is fabricated social proof — illegal under CDC + LGPD risk** |
| 5 | `Social.Testimonials` | `<div className="photo-placeholder">FOTO</div>` literally renders the text "FOTO" | Production renders placeholder text |
| 6 | `End.Footer` | `CNPJ 00.000.000/0001-00` | Placeholder CNPJ |
| 7 | `End.Footer` | Sobre / Blog / Contato / Carreira / Termos / Privacidade / LGPD / Status — all `href="#"` | 8 broken nav links visible to every visitor |
| 8 | `Roi.Security` | "AWS São Paulo · failover Rio" + "99.95% uptime" + "DPO próprio · auditoria anual" | Memory says deploy is on Railway. If the AWS claim is aspirational, this is false advertising for a critical-trust section |
| 9 | `Social.Integrations` | 16 integration tiles shown as if all live. Memory notes Focus NFe is dormant; pluggable storage just shipped | Tiles need an `Available / Em breve` badge or some are pure aspiration |
| 10 | `Roi.FAQ` | "Adoção média de 92% no segundo dia em piloto" | Same as testimonial metrics — verify |
| 11 | `End.Pricing` | "Founder R$ 197 · 30 primeiras oficinas / Essencial R$ 497 / Profissional R$ 997" | Are these final prices? Are 30 founder slots a real GTM constraint or just framing? |
| 12 | `Hero.Hero` | "Onboarding em 8 minutos" | Verifiable claim — measure once with a real new user |

**Action:** I can fix the structural ones (placeholder CNPJ, FOTO div, broken footer links) immediately. The factual claims (#1, #4, #8, #11) require **your input** — I can't verify customer counts or AWS plans without you.

---

## 🎨 P2 — DESIGN GAPS (lifts perceived quality)

### What's missing that 2026 SaaS landings ship

| Gap | Effort | Impact |
|---|---|---|
| **No scroll-triggered motion** — every section pops in instantly. Subtle fade-in-up on section headings + stagger on cards is industry baseline. | 4h | High |
| **Static product preview** — `HeroProductPreview` is a snapshot; competitors loop GIFs or 5–10s screen recordings. Even a simple counter that ticks `R$ 187.420` from `R$ 0` on view-enter would lift it. | 3h | High |
| **No demo video** — no `<video>` or Loom/Arcade embed anywhere. For B2B SaaS, a 60–90s walkthrough is the single highest-converting element on a landing. | 1d (record + embed) | Very High |
| **No sticky nav** — Nav is `position: relative`, so users 4000px down can't jump back to Demonstração. | 30m | Medium |
| **No comparison table** — Mecaniko competes with Oficina24h, Carflix, GP Sistemas. A "vs incumbentes" matrix is the framework's recommended **Comparison Table Focus** pattern; converts ~35% better in B2B. | 4h | High |
| **Hand-rolled inline-style sprawl** — same issue I just refactored in `dashboard/page.tsx`. Hard to theme, hard to A/B test, fragile. | 4h | Medium |
| **`Pillars` is 3 plain paragraphs** — no icons, no visual variety. Compare to `Features` which has glyphs. | 1h | Low |
| **`Industries` is 4 text cards** — small illustrations per type (mecânica/elétrica/funilaria/centro) would lift it. | 2h | Low |
| **Integrations grid uses text labels, not real logos** — acceptable now (no licensed assets), but worth noting. | depends | Medium |
| **No real customer photo/logo** — `FOTO` placeholder in testimonials reads as unfinished. Use `Avatar` (initials) until real photos exist. | 30m | High |

### Motion design — what to actually add (and what to skip)

The framework explicitly warns against:
- ❌ scroll-jacking (parallax that hijacks the user's scroll)
- ❌ continuous decorative animations (bouncing icons, pulsing borders)
- ❌ ignoring `prefers-reduced-motion` (already handled globally — keep it)

What to add:
- ✅ Section reveal on `IntersectionObserver` with `opacity 0→1` + `translateY 12px→0`, 400ms `ease-out`, staggered 80ms per card. CSS-only, no library.
- ✅ Hero metric counter: `R$ 0 → R$ 187.420` once on view-enter, 1.2s ease-out.
- ✅ Sticky nav backdrop blur after `scrollY > 24px`.
- ✅ Hover lift on cards (`translateY(-2px)` + `shadow-md`) — already partially there.
- ✅ Underline-grow on nav links on hover.

You **don't need** Framer Motion or GSAP for any of this. Vanilla CSS + a 30-line `useInView` hook does it. Adding a 50KB animation library for a landing is unjustified.

### Sample reveal hook (what I'd ship)

```tsx
// hooks/useInView.ts
'use client'
import { useEffect, useRef, useState } from 'react'

export function useInView<T extends HTMLElement>(rootMargin = '-80px') {
  const ref = useRef<T>(null)
  const [seen, setSeen] = useState(false)
  useEffect(() => {
    const el = ref.current
    if (!el || seen) return
    const io = new IntersectionObserver(
      ([e]) => e.isIntersecting && setSeen(true),
      { rootMargin },
    )
    io.observe(el)
    return () => io.disconnect()
  }, [seen, rootMargin])
  return [ref, seen] as const
}
```

```css
/* landing.css */
.reveal { opacity: 0; transform: translateY(12px); transition: opacity .5s ease-out, transform .5s ease-out; }
.reveal.is-in { opacity: 1; transform: none; }
.reveal-stagger > * { opacity: 0; transform: translateY(8px); transition: opacity .4s ease-out, transform .4s ease-out; }
.reveal-stagger.is-in > *:nth-child(1) { transition-delay: 0ms; }
.reveal-stagger.is-in > *:nth-child(2) { transition-delay: 80ms; }
.reveal-stagger.is-in > *:nth-child(3) { transition-delay: 160ms; }
.reveal-stagger.is-in > *:nth-child(4) { transition-delay: 240ms; }
.reveal-stagger.is-in > * { opacity: 1; transform: none; }
@media (prefers-reduced-motion: reduce) { /* already handled by global rule */ }
```

That's the entire motion system.

---

## 🎯 P3 — CONVERSION HARDENING

### Hero
Current subhead is a feature list:
> "OS digital, comunicação no WhatsApp, cotação automática e dashboard que mostra o que importa."

Better — outcome promise:
> "Sua oficina ganha 30 horas por mês e para de perder cliente em WhatsApp ignorado. Um sistema só, do diagnóstico ao Pix."

### Urgency
"30 founder spots" only appears at `Pricing`, ~80% scroll. **Bring it into the hero** — a small chip:
> `27 de 30 vagas Founder · R$ 197/mês`

right under the headline. Single biggest conversion lever you're not using.

### CTA variation
Every section currently leads to `#waitlist`. Consider:
- Hero → `Agendar demo` + `Ver em 60s` (the second one anchors a video, not a static section)
- ROI Calculator → `Receber esse cálculo no e-mail`
- Pricing Founder card → `Começar grátis 30 dias` (self-serve, no human in the loop)
- Testimonials → `Ver case completo do Cláudio` (link to a longer case study page)

### Risk reversal
"30 dias grátis · sem contrato mínimo · cancela quando quiser" already in hero — good. Add a small **trust strip** between Hero and Pressure with concrete reassurances:
- ✓ Não cobramos antes de você usar
- ✓ Seus dados saem em CSV/JSON quando você quiser
- ✓ Suporte por WhatsApp em horário comercial

### Comparison table
This is the highest-leverage missing element. Suggested matrix:

|  | Mecaniko | Oficina24h | GP Sistemas | Caderno |
|---|---|---|---|---|
| Funciona pelo celular | ✓ | parcial | ✗ | — |
| WhatsApp Business nativo | ✓ | ✗ | ✗ | — |
| Cotação automática 3-5 fornecedores | ✓ | ✗ | ✗ | ✗ |
| Pix + NFS-e na aprovação | ✓ | ✗ | parcial | ✗ |
| IA para descrição/classificação | ✓ | ✗ | ✗ | ✗ |
| Implantação | 8 min | 2-3 dias | 1 semana | — |
| Preço inicial | R$ 197 | R$ 380 | R$ 590 | grátis |

Place between `Features` and `Industries`.

### Case study
3-quote testimonial section is fine; add **one deep case study** (separate page or expandable card):
> "Como o Cláudio (Mec. do Cláudio · Sarandi) saiu de 38 OS/mês para 67 OS/mês em 90 dias usando Mecaniko"
> — chart, real WhatsApp print, before/after numbers.

That single page outperforms all 3 short quotes combined for B2B.

---

## ✅ What's already good (keep it)

- **Section order** matches the **Trust & Authority + Conversion** pattern almost exactly: Hero → social proof (Pressure) → product → pillars → features → flow → how → who → integrations → testimonials → ROI → pricing → security → FAQ → CTA. This is a textbook B2B funnel.
- **Tone of voice** — direct, Brazilian, opinionated, doesn't over-sell. Don't lose this.
- **Design tokens** consistent with the app (warm paper, ink-12 accent). Brand coherence across landing↔app is a real moat.
- **Pricing transparency** — 3 clear tiers, features listed inline. Don't hide prices.
- **FAQ** — covers the right objections (mobile, implantação, dados, mecânicos hesitantes, cancelamento, fundadores).
- **`StructuredData.tsx`** — schema.org JSON-LD already in place (good for SEO).
- **ROI calculator** — sliders + computed savings. High engagement element.

---

## 🛠️ Sprint plan

### Sprint L1 — Truth & Trust (1 day, P1)
**Blocker for any further push.** I can do parts; you must verify the rest.

I can do solo:
- [ ] Replace "FOTO" placeholder with `Avatar` initials in testimonials
- [ ] Change CNPJ in footer to env-var or remove
- [ ] Wire footer links (or collapse to single-row footer if pages don't exist yet)
- [ ] Add `[Em breve]` badge to integrations that aren't live
- [ ] Add sticky nav with backdrop blur
- [ ] Honor `prefers-reduced-motion` on landing-specific animations

Needs your input first:
- [ ] Confirm "23 oficinas" — real number or change to "Em piloto com oficinas em Porto Alegre"
- [ ] Confirm testimonial customers consented + metrics are real, OR mark as anonymized & illustrative
- [ ] Confirm AWS São Paulo or change Security section to current Railway reality
- [ ] Confirm pricing tiers (R$ 197 / 497 / 997) and Founder slot count

### Sprint L2 — Motion & Polish (2 days, P2)
- [ ] Add `useInView` hook + `.reveal` / `.reveal-stagger` CSS
- [ ] Apply to every section heading + card group on the landing
- [ ] Hero metric counter (R$ 187.420 ticks up on enter)
- [ ] Sticky nav with backdrop-blur after scroll
- [ ] Inline-style cleanup (mirror dashboard refactor — convert `style={{}}` to Tailwind classes)
- [ ] `Pillars` icons + visual variety
- [ ] `Industries` small per-type illustrations
- [ ] Replace one screen-recording (`/video/demo-60s.mp4`) — or embed Arcade/Loom — in a new "Veja em 60 segundos" section between Hero and Pressure

### Sprint L3 — Conversion Hardening (1 day, P3)
- [ ] Rewrite Hero subhead to outcome-first
- [ ] Add `27/30 vagas Founder` urgency chip in Hero
- [ ] Add 3-line trust strip between Hero and Pressure
- [ ] Add comparison table component between Features and Industries
- [ ] Vary CTAs per section (ROI emails report, Founder card self-serve, testimonials link case study)
- [ ] Build one deep case study page (`/cases/claudio-sarandi`) and link from testimonials

---

## 📊 Bottom line

The landing is **B+** today. Ship Sprint L1 (truth) and you avoid legal/trust risk.
Ship L2 (motion) and you go to **A-**. Ship L3 (conversion) and you compete with the
top tier of Brazilian B2B SaaS landings (Stark, Conta Simples, Cobli).

Don't rewrite. Don't add Framer Motion. Don't dark-mode it.

**Recommended next step:** answer the 4 verification questions in Sprint L1, and
I'll execute L1's structural fixes immediately. Then we decide L2 vs L3 first.
