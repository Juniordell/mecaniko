'use client'

import { useEffect, useRef, useState, type ReactNode } from 'react'
import { RevealV2 } from './Reveal'

interface Step {
  num: string
  title: string
  desc: string
  screen: ReactNode
}

const STEPS: Step[] = [
  {
    num: '01',
    title: 'Carro entra. OS abre.',
    desc:
      'O mecânico fotografa o veículo e dita por voz. Mecaniko classifica a urgência, sugere itens e gera a OS automaticamente.',
    screen: <ScreenIntake />,
  },
  {
    num: '02',
    title: 'Cotação dispara em 4 fornecedores.',
    desc:
      'Cada peça é cotada em paralelo. O sistema mostra o histórico de preço por SKU. Você escolhe e pede com 1 toque.',
    screen: <ScreenQuote />,
  },
  {
    num: '03',
    title: 'Cliente aprova no WhatsApp.',
    desc:
      'O orçamento chega item por item. Aprovação em três toques. Pix gerado na mesma mensagem.',
    screen: <ScreenWhatsApp />,
  },
  {
    num: '04',
    title: 'NFS-e e lembrete em 90 dias.',
    desc:
      'Nota fiscal sai automática. Cliente entra na régua de 30, 60 e 90 dias e volta porque alguém lembrou.',
    screen: <ScreenInvoice />,
  },
]

export function Story() {
  const [active, setActive] = useState(0)
  const stepRefs = useRef<Array<HTMLDivElement | null>>([])

  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') return
    const io = new IntersectionObserver(
      (entries) => {
        // Pick the topmost intersecting step.
        const inView = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)
        if (inView.length === 0) return
        const idx = stepRefs.current.indexOf(inView[0].target as HTMLDivElement)
        if (idx >= 0) setActive(idx)
      },
      { rootMargin: '-40% 0px -40% 0px', threshold: 0.01 },
    )
    stepRefs.current.forEach((el) => el && io.observe(el))
    return () => io.disconnect()
  }, [])

  return (
    <section className="v2-section" id="produto" style={{ background: 'var(--v2-surface-2)' }}>
      <div className="v2-container">
        <RevealV2 style={{ textAlign: 'center', marginBottom: 64, maxWidth: 720, marginLeft: 'auto', marginRight: 'auto' }}>
          <span className="v2-eyebrow">
            <span className="v2-eyebrow__pulse" aria-hidden />
            Como funciona
          </span>
          <h2 className="v2-h1" style={{ marginTop: 8 }}>
            Quatro passos. Do box ao retorno.
          </h2>
          <p className="v2-lede" style={{ marginTop: 16 }}>
            O fluxo todo cabe em quatro momentos. Sem PDF, sem e-mail, sem ligação perdida.
          </p>
        </RevealV2>

        <div className="v2-story">
          <div className="v2-story__pinned">
            <div className="v2-story__phone" aria-hidden>
              <div className="v2-story__screen">
                {STEPS.map((s, i) => (
                  <div
                    key={i}
                    className={'v2-story__screen-frame' + (active === i ? ' is-active' : '')}
                  >
                    {s.screen}
                  </div>
                ))}
              </div>
            </div>
          </div>
          <div className="v2-story__steps">
            {STEPS.map((s, i) => (
              <div
                key={i}
                ref={(el) => { stepRefs.current[i] = el }}
                className={'v2-story__step' + (active === i ? ' is-active' : '')}
              >
                <div className="v2-story__step-num">{s.num}</div>
                <div>
                  <div className="v2-h3" style={{ marginBottom: 6 }}>{s.title}</div>
                  <div style={{ fontSize: 14, color: 'var(--v2-ink-9)', lineHeight: 1.55 }}>
                    {s.desc}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}

/* ─── PHONE SCREENS — illustrative SVG/JSX content ─── */

function ScreenShell({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div style={{ position: 'absolute', inset: 0, padding: '32px 14px 14px', display: 'flex', flexDirection: 'column', gap: 8 }}>
      <div style={{ fontSize: 11, color: 'var(--v2-ink-7)', fontWeight: 600, padding: '0 4px 6px' }}>
        {title}
      </div>
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 8 }}>
        {children}
      </div>
    </div>
  )
}

function Pill({ tone, children }: { tone: 'gold' | 'green' | 'blue' | 'mute'; children: ReactNode }) {
  const colors: Record<string, { bg: string; fg: string }> = {
    gold:  { bg: 'rgba(229,185,53,0.15)', fg: '#6F571A' },
    green: { bg: 'rgba(22,163,74,0.12)',  fg: '#14532D' },
    blue:  { bg: 'rgba(37,99,235,0.12)',  fg: '#1E40AF' },
    mute:  { bg: '#F4F2EC',               fg: '#5F6470' },
  }
  const c = colors[tone]
  return (
    <span style={{
      fontSize: 9.5, fontWeight: 700, padding: '2px 6px', borderRadius: 4,
      textTransform: 'uppercase', letterSpacing: '0.05em',
      background: c.bg, color: c.fg, display: 'inline-block',
    }}>{children}</span>
  )
}

function ScreenIntake() {
  return (
    <ScreenShell title="Nova OS · 09:42">
      <div style={{ background: '#F4F2EC', borderRadius: 8, padding: 10, fontSize: 11 }}>
        <div style={{ fontWeight: 600, color: '#1C1F23' }}>Honda Civic LXL · 2014</div>
        <div className="v2-mono" style={{ fontSize: 10, color: '#5F6470', marginTop: 2 }}>IUR-3402 · 142.380 km</div>
      </div>
      <div style={{ display: 'flex', gap: 6, fontSize: 10, color: '#5F6470' }}>
        <Pill tone="blue">📷 3 fotos</Pill>
        <Pill tone="gold">🎤 voz</Pill>
        <Pill tone="green">IA ✓</Pill>
      </div>
      <div style={{ fontSize: 10, color: '#5F6470', marginTop: 4 }}>Itens diagnosticados</div>
      {[
        { name: 'Correia distribuição', urg: 'high' as const },
        { name: 'Rolamento tensor',     urg: 'high' as const },
        { name: "Bomba d'água",         urg: 'med' as const },
      ].map((it, i) => (
        <div key={i} style={{
          background: '#fff', border: '1px solid #E6E4DE', borderRadius: 6,
          padding: 8, fontSize: 11, display: 'flex', justifyContent: 'space-between', alignItems: 'center',
        }}>
          <span style={{ color: '#1C1F23' }}>{it.name}</span>
          <Pill tone={it.urg === 'high' ? 'gold' : 'mute'}>{it.urg === 'high' ? 'Urg' : 'Rec'}</Pill>
        </div>
      ))}
    </ScreenShell>
  )
}

function ScreenQuote() {
  const fornecedores = [
    { n: 'AutoPeças BR',   p: 'R$ 380', best: true },
    { n: 'Cinoa',          p: 'R$ 412' },
    { n: 'Mecanizou',      p: 'R$ 425' },
    { n: 'AutoCenter POA', p: 'R$ 440' },
  ]
  return (
    <ScreenShell title="Cotação · Correia">
      <div style={{ fontSize: 10, color: '#5F6470', marginBottom: 4 }}>4 propostas em 47 segundos</div>
      {fornecedores.map((f, i) => (
        <div key={i} style={{
          background: f.best ? 'rgba(229,185,53,0.08)' : '#fff',
          border: '1px solid ' + (f.best ? 'rgba(229,185,53,0.4)' : '#E6E4DE'),
          borderRadius: 6, padding: 8,
          display: 'flex', justifyContent: 'space-between', alignItems: 'center',
          fontSize: 11,
        }}>
          <span style={{ color: '#1C1F23', fontWeight: 500 }}>{f.n}</span>
          <span style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
            {f.best && <Pill tone="gold">menor</Pill>}
            <span className="v2-mono" style={{ fontWeight: 700, color: '#1C1F23' }}>{f.p}</span>
          </span>
        </div>
      ))}
      <button style={{
        marginTop: 6, height: 32, background: '#1C1F23', color: '#fff',
        border: 0, borderRadius: 6, fontSize: 11, fontWeight: 600, fontFamily: 'inherit', cursor: 'pointer',
      }}>Pedir do AutoPeças BR →</button>
    </ScreenShell>
  )
}

function ScreenWhatsApp() {
  return (
    <ScreenShell title="WhatsApp">
      <div style={{ background: '#0b141a', borderRadius: 8, padding: 10, color: '#e9edef', fontSize: 10 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, paddingBottom: 8, borderBottom: '1px solid rgba(255,255,255,0.08)', marginBottom: 8 }}>
          <div style={{ width: 22, height: 22, background: '#1C1F23', borderRadius: '50%' }} />
          <span style={{ fontSize: 11, fontWeight: 600 }}>Oficina Bento</span>
        </div>
        <div style={{ background: '#202c33', padding: 8, borderRadius: '0 6px 6px 6px', marginBottom: 6 }}>
          <div style={{ fontWeight: 600, marginBottom: 3 }}>Bom dia, Sr. Adriano.</div>
          <div style={{ marginBottom: 6, lineHeight: 1.4 }}>Diagnóstico do Civic. Total: <strong>R$ 1.220</strong></div>
          <div style={{ background: '#005c4b', padding: 6, borderRadius: 4, textAlign: 'center', fontSize: 10, fontWeight: 600 }}>
            Ver e aprovar →
          </div>
        </div>
        <div style={{ textAlign: 'right', fontSize: 8, opacity: 0.6 }}>09:43 ✓✓</div>
      </div>
      <div style={{ background: '#fff', border: '1px solid #E6E4DE', borderRadius: 6, padding: 8, fontSize: 10, marginTop: 4 }}>
        <div style={{ color: '#16A34A', fontWeight: 700, marginBottom: 4 }}>✓ Cliente aprovou</div>
        <div style={{ color: '#5F6470' }}>3 itens · em 2m 43s</div>
      </div>
    </ScreenShell>
  )
}

function ScreenInvoice() {
  return (
    <ScreenShell title="Pagamento · Pix">
      <div style={{
        background: '#fff', border: '1px solid #E6E4DE', borderRadius: 8,
        padding: 16, textAlign: 'center', marginBottom: 4,
      }}>
        <div style={{ fontSize: 10, color: '#5F6470', marginBottom: 8 }}>Total a pagar</div>
        <div className="v2-mono" style={{ fontSize: 22, fontWeight: 700, color: '#1C1F23', letterSpacing: '-0.02em' }}>
          R$ 1.220
        </div>
        <div style={{
          marginTop: 12, width: 80, height: 80, margin: '12px auto 0',
          background: 'repeating-conic-gradient(#1C1F23 0% 25%, #fff 0% 50%) 50% / 12px 12px',
          borderRadius: 6,
        }} aria-hidden />
      </div>
      <div style={{ background: 'rgba(22,163,74,0.1)', border: '1px solid rgba(22,163,74,0.25)', borderRadius: 6, padding: 8, fontSize: 10 }}>
        <div style={{ color: '#14532D', fontWeight: 700, marginBottom: 2 }}>✓ Pago · NFS-e emitida</div>
        <div className="v2-mono" style={{ color: '#16A34A', fontSize: 9 }}>Protocolo #00428</div>
      </div>
      <div style={{ fontSize: 10, color: '#5F6470', marginTop: 4 }}>
        Lembrete em 90 dias agendado
      </div>
    </ScreenShell>
  )
}
