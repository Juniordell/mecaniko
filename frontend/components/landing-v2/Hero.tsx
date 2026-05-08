'use client'

import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'
import { MecanikoLockup } from '@/components/landing/Brand'

interface KanbanCard {
  id: string
  title: string
  tag: 'high' | 'med' | 'low'
  meta: string
}

const COLUMNS: Array<{ key: 'wait' | 'doing' | 'done'; label: string; dot: string }> = [
  { key: 'wait',  label: 'Aguardando', dot: '#9AA0A6' },
  { key: 'doing', label: 'Em serviço', dot: '#2563EB' },
  { key: 'done',  label: 'Pronto',     dot: '#16A34A' },
]

const DECK: KanbanCard[] = [
  { id: 'OS-4827', title: 'Honda Civic · Correia', tag: 'high', meta: 'IUR-3402' },
  { id: 'OS-4828', title: 'VW Gol · Pastilhas',    tag: 'med',  meta: 'LMP-7821' },
  { id: 'OS-4829', title: "Fiat Strada · Bomba",   tag: 'med',  meta: 'KSA-9920' },
  { id: 'OS-4830', title: 'Toyota Corolla · Óleo', tag: 'low',  meta: 'GFP-1188' },
  { id: 'OS-4831', title: 'Hilux · Suspensão',     tag: 'high', meta: 'NRD-8412' },
  { id: 'OS-4832', title: 'Onix · Rev. 30k',       tag: 'low',  meta: 'JTQ-4477' },
]

type Layout = Record<'wait' | 'doing' | 'done', KanbanCard[]>

const INITIAL: Layout = {
  wait: [DECK[0], DECK[3]],
  doing: [DECK[1], DECK[4]],
  done: [DECK[2], DECK[5]],
}

const tagClass = (t: KanbanCard['tag']) => `v2-dash__card-tag v2-dash__card-tag--${t}`
const fmtMoney = (n: number) =>
  'R$ ' + n.toLocaleString('pt-BR', { minimumFractionDigits: 0, maximumFractionDigits: 0 })

/** Counts up from 0 → target on view-enter. */
function useCountUp(target: number, duration = 1400) {
  const [value, setValue] = useState(0)
  const ref = useRef<HTMLDivElement>(null)
  const startedRef = useRef(false)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    if (typeof IntersectionObserver === 'undefined') {
      setValue(target); return
    }
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    if (reduce) { setValue(target); return }
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting || startedRef.current) return
        startedRef.current = true
        const start = performance.now()
        const tick = (now: number) => {
          const t = Math.min(1, (now - start) / duration)
          const eased = 1 - Math.pow(1 - t, 3)
          setValue(Math.round(target * eased))
          if (t < 1) requestAnimationFrame(tick)
        }
        requestAnimationFrame(tick)
        io.disconnect()
      },
      { rootMargin: '-40px' },
    )
    io.observe(el)
    return () => io.disconnect()
  }, [target, duration])
  return [ref, value] as const
}

/** Auto-cycles a card across columns every ~3.5s. The intent is "look at
 *  this — the workshop is alive". Card moves: wait → doing → done → off.
 *  Then a fresh card appears in wait. */
function useKanbanLoop() {
  const [layout, setLayout] = useState<Layout>(INITIAL)
  const tick = useRef(0)

  useEffect(() => {
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    if (reduce) return
    const id = window.setInterval(() => {
      setLayout((prev) => {
        // Move first 'done' off, shift first 'doing' → 'done',
        // shift first 'wait' → 'doing', spawn new card in 'wait'.
        tick.current += 1
        const next: Layout = {
          wait: prev.wait.slice(),
          doing: prev.doing.slice(),
          done: prev.done.slice(),
        }
        // Drop the oldest done card
        if (next.done.length > 0) next.done.shift()
        // Promote first doing → done
        if (next.doing.length > 0) {
          const c = next.doing.shift()
          if (c) next.done.push(c)
        }
        // Promote first wait → doing
        if (next.wait.length > 0) {
          const c = next.wait.shift()
          if (c) next.doing.push(c)
        }
        // Spawn a new wait card
        const counter = 4833 + tick.current
        const fresh = DECK[tick.current % DECK.length]
        next.wait.push({
          id: `OS-${counter}`,
          title: fresh.title,
          tag: fresh.tag,
          meta: fresh.meta,
        })
        return next
      })
    }, 3200)
    return () => window.clearInterval(id)
  }, [])

  return layout
}

export function HeroV2() {
  const [scrolled, setScrolled] = useState(false)
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  return (
    <>
      <NavV2 scrolled={scrolled} />
      <section className="v2-hero">
        <div className="v2-grid-bg" aria-hidden />
        <div
          className="v2-orb v2-orb--gold"
          style={{ width: 520, height: 520, top: -160, right: -120 }}
          aria-hidden
        />
        <div
          className="v2-orb v2-orb--ink"
          style={{ width: 380, height: 380, bottom: -160, left: -80 }}
          aria-hidden
        />
        <div className="v2-container">
          <div className="v2-hero__layout">
            <div className="v2-hero__copy">
              <span className="v2-eyebrow">
                <span className="v2-eyebrow__pulse" aria-hidden />
                Sistema operacional pra oficinas
              </span>
              <h1 className="v2-display">
                O sistema que sua oficina precisa para{' '}
                <span className="v2-display--alt">crescer</span>.
              </h1>
              <p className="v2-lede v2-hero__sub">
                OS digital, comunicação no WhatsApp, cotação automática e dashboard
                que mostra o que importa. Tudo em um só lugar — pelo celular.
              </p>
              <div className="v2-hero__cta">
                <a href="#waitlist" className="v2-btn v2-btn--primary">
                  Agendar demonstração
                  <span className="v2-btn__arrow" aria-hidden>→</span>
                </a>
                <a href="#produto" className="v2-btn v2-btn--ghost">
                  Ver o produto
                </a>
              </div>
              <div className="v2-hero__bullets">
                {['30 dias grátis', 'Sem contrato mínimo', 'Onboarding em 8 minutos'].map((b) => (
                  <span key={b} className="v2-hero__bullet">
                    <span className="v2-hero__check" aria-hidden>
                      <svg width="9" height="9" viewBox="0 0 12 12" fill="none">
                        <path d="M2 6l3 3 5-6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    </span>
                    {b}
                  </span>
                ))}
              </div>
            </div>
            <HeroDashboard />
          </div>
        </div>
      </section>
    </>
  )
}

function NavV2({ scrolled }: { scrolled: boolean }) {
  const [progress, setProgress] = useState(0)
  useEffect(() => {
    const onScroll = () => {
      const h = document.documentElement
      const pct = (h.scrollTop / Math.max(h.scrollHeight - h.clientHeight, 1)) * 100
      setProgress(Math.min(100, Math.max(0, pct)))
    }
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  return (
    <nav className={'v2-nav' + (scrolled ? ' is-scrolled' : '')}>
      <div className="v2-container v2-nav__inner">
        <Link href="/" aria-label="Mecaniko">
          <MecanikoLockup iconSize={26} wordSize={17} color="#1C1F23" />
        </Link>
        <div className="v2-nav__links">
          <a href="#produto">Produto</a>
          <a href="#features">Features</a>
          <a href="#numeros">Resultados</a>
          <a href="#planos">Planos</a>
          <a href="#faq">FAQ</a>
        </div>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <Link href="/login" className="v2-btn v2-btn--ghost v2-btn--sm">Entrar</Link>
          <a href="#waitlist" className="v2-btn v2-btn--primary v2-btn--sm">
            Demonstração
          </a>
        </div>
      </div>
      <div className="v2-nav__progress" style={{ width: `${progress}%` }} aria-hidden />
    </nav>
  )
}

function HeroDashboard() {
  const [revRef, faturamento] = useCountUp(187420)
  const layout = useKanbanLoop()

  return (
    <div className="v2-dash" role="img" aria-label="Mock do dashboard Mecaniko com OS sendo movimentadas">
      <div className="v2-dash__chrome">
        <span className="v2-dash__dot" style={{ background: '#E94B57' }} />
        <span className="v2-dash__dot" style={{ background: '#F2C94C' }} />
        <span className="v2-dash__dot" style={{ background: '#22C55E' }} />
        <span className="v2-dash__url">app.mecaniko.com.br</span>
        <span className="v2-dash__live">
          <span className="v2-dash__live-dot" aria-hidden />
          ao vivo
        </span>
      </div>
      <div className="v2-dash__body">
        <div className="v2-dash__metric-row">
          <div>
            <div className="v2-dash__metric-label">Faturamento · este mês</div>
            <div ref={revRef} className="v2-dash__metric-value">
              {fmtMoney(faturamento)}
              <span className="v2-dash__metric-trend">↗ 12%</span>
            </div>
          </div>
        </div>
        <div className="v2-dash__kanban">
          {COLUMNS.map((col) => (
            <div key={col.key} className="v2-dash__col">
              <div className="v2-dash__col-head">
                <span className="v2-dash__col-dot" style={{ background: col.dot }} />
                {col.label}
              </div>
              {layout[col.key].map((card) => (
                <div key={card.id + col.key} className="v2-dash__card">
                  <div className="v2-dash__card-id">{card.id}</div>
                  <div className="v2-dash__card-title">{card.title}</div>
                  <div className="v2-dash__card-foot">
                    <span className="v2-mono">{card.meta}</span>
                    <span className={tagClass(card.tag)}>
                      {card.tag === 'high' ? 'urg' : card.tag === 'med' ? 'med' : 'ok'}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
