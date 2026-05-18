# Landing copy-review punchlist (owner decision)

From the 2026-05-16 design/UX audit, Phase 5. These are **trust-sensitive
marketing claims** the report said should be "verified, measured, or
softer." Phase 5 fixed the highest-integrity ones in code; the rest are
GTM/positioning calls for Nelson, not code-quality fixes — flagged here
rather than silently rewritten.

## Fixed in code (Phase 5, commit on `codex/design-ux-audit-2026-05-16`)
- `Hero.tsx`: removed the fabricated live scarcity counter
  (`FOUNDER_REMAINING = 27 // TODO`) → "Plano Founder · R$ 197/mês ·
  vagas limitadas" (honest limit, no fake live number).
- `Hero.tsx`: "A oficina ganha **30 horas por mês**" (unverified stat) →
  mechanism-based copy (no fabricated number).
- `Hero.tsx`: hero proof bullet "Onboarding em 8 minutos" → "Onboarding
  guiado, sem instalação".
- `Hero.tsx`: mock dashboard now labelled "tela ilustrativa" so its
  example numbers (R$ 187.420 etc.) aren't presented as real data.
- `Features.tsx` Pillars: "Onboarding em 8 minutos" → "Onboarding
  guiado por vídeo" (kept the real, defensible "primeira OS no mesmo dia").

## Open — needs Nelson's call (positioning, not code)
- `Compare.tsx:24` — comparison table "Implantação: **8 min**" vs
  competitors. Strong differentiator; keep only if the ~8-min onboarding
  video is real/target. Decide: keep, soften, or footnote "meta".
- `Roi.tsx:116` (FAQ) + `StructuredData.tsx:10` — "Onboarding por vídeo
  de **8 minutos**". The VideoTeaser still says "demo · em breve" (video
  not produced). Align these once the real video exists, or soften now.
- Pilot/social proof: `Hero.tsx` Pressure logos + `Social.tsx`
  testimonials are illustrative until each oficina signs consent
  (CDC art. 37 + LGPD) — code comments already note this. Replace with
  real, consented names/quotes before public launch.
- Report Phase 5 also asks for **real product media** (VideoTeaser is a
  placeholder) and verified case-study assets — a content task.

## Deferred (documented, not a regression)
- Broad inline-style → landing-primitive refactor of
  `HeroProductPreview` (~40 inline-styled nodes): cosmetic debt, high
  visual-regression risk on a marketing page with no local runtime.
  Landing is intentionally lint-excluded (own scoped palette in
  `landing.css`), so this carries no lint/token debt. Do as its own
  focused pass with visual verification.
