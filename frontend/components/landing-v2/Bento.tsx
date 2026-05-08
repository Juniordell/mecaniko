'use client'

import { useRef, type CSSProperties, type ReactNode } from 'react'
import { RevealV2 } from './Reveal'

type Size = 'xl' | 'lg' | 'md' | 'tall'

interface Tile {
  size: Size
  title: string
  desc: string
  icon: ReactNode
  /** Optional visual mock that fills the right side (xl) or bottom (tall). */
  inlineViz?: ReactNode
  bottomViz?: ReactNode
}

const stroke = {
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.5,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
}

/* ── visual mocks for tiles ─────────────────────────────────── */

function OSMockMini() {
  return (
    <div className="v2-bento__viz-inline">
      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 9, color: 'var(--v2-ink-7)' }}>
        <span>OS-4827</span>
        <span style={{ background: 'rgba(229,185,53,0.18)', color: 'var(--v2-accent-deep)', padding: '1px 5px', borderRadius: 3, fontSize: 8, fontWeight: 700 }}>URG</span>
      </div>
      <div style={{ fontFamily: 'var(--v2-sans)', fontSize: 11, fontWeight: 600, color: 'var(--v2-ink-12)', lineHeight: 1.3 }}>
        Honda Civic · Correia
      </div>
      <div style={{ fontSize: 9, color: 'var(--v2-ink-7)' }}>IUR-3402 · 142.380 km</div>
      <div style={{ marginTop: 4, display: 'flex', flexDirection: 'column', gap: 4 }}>
        {['Correia distribuição', 'Rolamento tensor', "Bomba d'água"].map((t, i) => (
          <div key={i} style={{
            background: '#fff',
            border: '1px solid var(--v2-line)',
            borderRadius: 5,
            padding: '6px 8px',
            fontFamily: 'var(--v2-sans)', fontSize: 10, color: 'var(--v2-ink-11)',
          }}>{t}</div>
        ))}
      </div>
      <div style={{
        marginTop: 4, padding: '6px 8px',
        background: 'var(--v2-ink-12)', color: '#fff',
        borderRadius: 5, fontSize: 10, fontWeight: 600,
        textAlign: 'center',
      }}>
        Total · R$ 1.220
      </div>
    </div>
  )
}

function QuoteMockBottom() {
  return (
    <div className="v2-bento__viz">
      {[
        { n: 'AutoPeças BR', p: 'R$ 380', best: true },
        { n: 'Cinoa', p: 'R$ 412' },
        { n: 'Mecanizou', p: 'R$ 425' },
      ].map((f, i) => (
        <div key={i} style={{
          display: 'flex', justifyContent: 'space-between', alignItems: 'center',
          padding: '6px 10px',
          background: f.best ? 'rgba(229,185,53,0.08)' : 'var(--v2-surface-2)',
          border: '1px solid ' + (f.best ? 'rgba(229,185,53,0.4)' : 'var(--v2-line-soft)'),
          borderRadius: 6, fontSize: 11,
        }}>
          <span style={{ color: 'var(--v2-ink-11)', fontWeight: f.best ? 600 : 500 }}>{f.n}</span>
          <span style={{ fontFamily: 'var(--v2-mono)', fontWeight: 700, color: 'var(--v2-ink-12)' }}>{f.p}</span>
        </div>
      ))}
    </div>
  )
}

const TILES: Tile[] = [
  {
    size: 'xl',
    title: 'OS digital, do box ao Pix.',
    desc:
      'Foto, voz, descrição estruturada por IA. O mecânico abre uma OS em 30 segundos pelo celular — e a oficina inteira vê em tempo real.',
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" {...stroke}>
        <rect x="4" y="3" width="14" height="18" rx="2" />
        <line x1="8" y1="8" x2="14" y2="8" />
        <line x1="8" y1="12" x2="14" y2="12" />
        <line x1="8" y1="16" x2="11" y2="16" />
      </svg>
    ),
    inlineViz: <OSMockMini />,
  },
  {
    size: 'md',
    title: 'WhatsApp Business',
    desc: 'Diagnóstico, orçamento e lembrete no canal que o cliente já usa.',
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" {...stroke}>
        <path d="M21 11.5a8.4 8.4 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.4 8.4 0 0 1-3.8-.9L3 21l1.9-5.7a8.4 8.4 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.4 8.4 0 0 1 3.8-.9h.5a8.5 8.5 0 0 1 8 8v.5z" />
      </svg>
    ),
  },
  {
    size: 'md',
    title: 'Pix + NFS-e na hora',
    desc: 'Cobrança gerada na aprovação. Nota fiscal sai automaticamente.',
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" {...stroke}>
        <path d="M12 2 4 6v6c0 5 3.5 9 8 10 4.5-1 8-5 8-10V6l-8-4z" />
        <path d="M9 12l2 2 4-4" />
      </svg>
    ),
  },
  {
    size: 'tall',
    title: 'Cotação automática',
    desc:
      'Cota peça em 3 a 5 fornecedores em paralelo. Histórico de preço por SKU. Você escolhe e pede com 1 clique.',
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" {...stroke}>
        <rect x="3" y="6" width="6" height="6" rx="1" />
        <rect x="15" y="6" width="6" height="6" rx="1" />
        <rect x="9" y="14" width="6" height="6" rx="1" />
        <path d="M9 9h6M12 12v2" />
      </svg>
    ),
    bottomViz: <QuoteMockBottom />,
  },
  {
    size: 'lg',
    title: 'Estoque vivo',
    desc: 'Entrada e saída em tempo real, ligado à OS. Curva ABC sem planilha.',
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" {...stroke}>
        <path d="M21 16V8a2 2 0 0 0-1-1.7l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.7l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" />
        <path d="M3.3 7 12 12l8.7-5M12 22V12" />
      </svg>
    ),
  },
  {
    size: 'lg',
    title: 'IA pró-oficina',
    desc:
      'Sugestão de itens, descrição técnica e classificação de urgência a partir da foto e da voz do mecânico.',
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" {...stroke}>
        <circle cx="12" cy="12" r="2" fill="currentColor" />
        <circle cx="12" cy="12" r="6" />
        <circle cx="12" cy="12" r="10" />
      </svg>
    ),
  },
  {
    size: 'md',
    title: 'Lembretes automáticos',
    desc: 'Cliente volta porque alguém lembrou. Régua de 30, 60 e 90 dias.',
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" {...stroke}>
        <circle cx="12" cy="12" r="9" />
        <path d="M12 7v5l3 2" />
      </svg>
    ),
  },
  {
    size: 'md',
    title: 'Multi-loja',
    desc: 'Visão consolidada de até 5 lojas: margem, faturamento e ranking.',
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" {...stroke}>
        <rect x="3" y="3" width="7" height="7" rx="1.5" />
        <rect x="14" y="3" width="7" height="7" rx="1.5" />
        <rect x="3" y="14" width="7" height="7" rx="1.5" />
        <rect x="14" y="14" width="7" height="7" rx="1.5" />
      </svg>
    ),
  },
]

function Tile({ tile }: { tile: Tile }) {
  const ref = useRef<HTMLDivElement>(null)
  const onMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const el = ref.current
    if (!el) return
    const rect = el.getBoundingClientRect()
    el.style.setProperty('--mx', `${e.clientX - rect.left}px`)
    el.style.setProperty('--my', `${e.clientY - rect.top}px`)
  }
  return (
    <div
      ref={ref}
      onMouseMove={onMouseMove}
      className={`v2-bento__tile v2-bento__tile--${tile.size}`}
    >
      <div className="v2-bento__body">
        <div className="v2-bento__icon" aria-hidden>{tile.icon}</div>
        <div className="v2-h3 v2-bento__title">{tile.title}</div>
        <div className="v2-bento__desc">{tile.desc}</div>
        {tile.bottomViz}
      </div>
      {tile.inlineViz}
    </div>
  )
}

export function Bento() {
  return (
    <section className="v2-section" id="features">
      <div className="v2-container">
        <RevealV2 style={{ textAlign: 'center', marginBottom: 56, maxWidth: 720, marginLeft: 'auto', marginRight: 'auto' } as CSSProperties}>
          <span className="v2-eyebrow">
            <span className="v2-eyebrow__pulse" aria-hidden />
            Recursos
          </span>
          <h2 className="v2-h1" style={{ marginTop: 8 }}>
            Tudo num só lugar. Nada que sobre.
          </h2>
          <p className="v2-lede" style={{ marginTop: 16 }}>
            Oito ferramentas integradas em um único fluxo, desenhadas a partir
            de problemas reais que ouvimos no chão da oficina.
          </p>
        </RevealV2>
        <div className="v2-bento">
          {TILES.map((t, i) => (
            <Tile key={i} tile={t} />
          ))}
        </div>
      </div>
    </section>
  )
}
