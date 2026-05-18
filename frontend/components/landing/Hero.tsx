'use client'

import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'
import { MecanikoLockup } from './Brand'
import { Reveal } from './Reveal'

// Honest scarcity: the Founder plan really is limited, but we don't have a
// live remaining-count source. Asserting a precise fake number ("27 de 30")
// is trust-sensitive (design audit 2026-05-16) — copy below states the
// limit without fabricating a live counter.

export function Nav() {
  const [scrolled, setScrolled] = useState(false)
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  return (
    <nav className={'nav' + (scrolled ? ' is-scrolled' : '')}>
      <div className="container nav-inner">
        <Link href="/" className="nav-logo" aria-label="Mecaniko · página inicial">
          <MecanikoLockup iconSize={28} wordSize={18} color="#1C1F23" />
        </Link>
        <div className="nav-links hidden md:flex">
          <a href="#produto">Produto</a>
          <a href="#features">Features</a>
          <a href="#integracoes">Integrações</a>
          <a href="#planos">Planos</a>
          <a href="#faq">FAQ</a>
        </div>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <Link href="/login" className="btn btn--ghost" style={{ height: 36, fontSize: 13 }}>Entrar</Link>
          <a href="#waitlist" className="btn btn--primary" style={{ height: 36, fontSize: 13 }}>
            Demonstração
          </a>
        </div>
      </div>
    </nav>
  )
}

/** Counts a number from 0 → target once on view-enter, ~1.2s ease-out. */
function useCountUp(target: number, duration = 1200) {
  const [value, setValue] = useState(0)
  const ref = useRef<HTMLDivElement>(null)
  const startedRef = useRef(false)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    if (typeof IntersectionObserver === 'undefined') {
      setValue(target)
      return
    }
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    if (reduce) {
      setValue(target)
      return
    }
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting || startedRef.current) return
        startedRef.current = true
        const start = performance.now()
        const tick = (now: number) => {
          const t = Math.min(1, (now - start) / duration)
          // ease-out cubic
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

function HeroProductPreview() {
  const [tickerRef, faturamento] = useCountUp(187420)
  const fmt = (n: number) =>
    'R$ ' +
    n.toLocaleString('pt-BR', { minimumFractionDigits: 0, maximumFractionDigits: 0 })

  return (
    <div className="card" style={{ padding: 0, overflow: 'hidden', boxShadow: '0 16px 48px -16px rgba(28,31,35,0.22)' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '10px 14px', borderBottom: '1px solid var(--line-soft)', background: 'var(--surface-2)' }}>
        <span style={{ width: 10, height: 10, borderRadius: '50%', background: '#E94B57' }}></span>
        <span style={{ width: 10, height: 10, borderRadius: '50%', background: '#F2C94C' }}></span>
        <span style={{ width: 10, height: 10, borderRadius: '50%', background: '#22C55E' }}></span>
        <span style={{ marginLeft: 12, fontSize: 12, color: 'var(--faint)' }}>app.mecaniko.com.br · tela ilustrativa</span>
      </div>
      <div style={{ padding: 20 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 4 }}>
          <div style={{ fontSize: 12, color: 'var(--mute)' }}>Faturamento · este mês</div>
          <div style={{ fontSize: 11, color: '#22C55E' }}>↗ 12%</div>
        </div>
        <div
          ref={tickerRef}
          className="num metric-tick"
          style={{ fontSize: 28, fontWeight: 700, color: 'var(--gunmetal)', marginBottom: 18 }}
        >
          {fmt(faturamento)}
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 18 }}>
          {([
            { l: 'Ticket médio', v: 'R$ 642' },
            { l: 'Retorno 90 dias', v: '38%' },
            { l: 'Tempo parado', v: '1d 14h' },
            { l: 'OS este mês', v: '87' },
          ] as const).map((s, i) => (
            <div key={i} style={{ padding: '10px 12px', background: 'var(--surface-2)', borderRadius: 6 }}>
              <div style={{ fontSize: 11, color: 'var(--mute)', marginBottom: 4 }}>{s.l}</div>
              <div className="num" style={{ fontSize: 16, fontWeight: 600, color: 'var(--gunmetal)' }}>{s.v}</div>
            </div>
          ))}
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          {([
            { who: 'Honda Civic · IUR-3402', s: 'Em diagnóstico', c: '#F2C94C' },
            { who: 'VW Gol · LMP-7821', s: 'Aprovação cliente', c: '#22C55E' },
            { who: 'Fiat Strada · KSA-9920', s: 'Aguardando peça', c: 'var(--faint)' },
          ] as const).map((it, i) => (
            <div key={i} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 12px', border: '1px solid var(--line-soft)', borderRadius: 6, fontSize: 12 }}>
              <span style={{ color: 'var(--gunmetal)' }}>{it.who}</span>
              <span style={{ display: 'flex', alignItems: 'center', gap: 6, color: 'var(--mute)' }}>
                <span style={{ width: 6, height: 6, borderRadius: '50%', background: it.c }}></span>
                {it.s}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

function HeroPergunta() {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-10 md:gap-16 items-center">
      <div>
        <Reveal>
          <div className="urgency-chip">
            <span className="urgency-chip__pulse" aria-hidden />
            Plano Founder · R$ 197/mês · vagas limitadas
          </div>
          <div className="eyebrow" style={{ marginBottom: 20 }}>
            <span className="dot"></span>Software para oficinas mecânicas
          </div>
          <h1 className="display" style={{ marginBottom: 20 }}>
            O sistema que sua oficina precisa para crescer.
          </h1>
          <p className="lede" style={{ marginBottom: 32, maxWidth: 480 }}>
            Menos tempo no telefone e no caderno: o cliente aprova o orçamento
            em três toques e o Pix sai automático. Um sistema só, do
            diagnóstico à nota fiscal — tudo no celular.
          </p>
          <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', marginBottom: 24 }}>
            <a href="#waitlist" className="btn btn--primary">
              Agendar demonstração
              <span className="arrow">→</span>
            </a>
            <a href="#demo-60s" className="btn btn--ghost">Ver em 60 segundos</a>
          </div>
          <div style={{ display: 'flex', gap: 24, fontSize: 13, color: 'var(--mute)', flexWrap: 'wrap' }}>
            <span>✓ 30 dias grátis</span>
            <span>✓ Sem contrato mínimo</span>
            <span>✓ Onboarding guiado, sem instalação</span>
          </div>
        </Reveal>
      </div>
      <Reveal delay={120}>
        <HeroProductPreview />
      </Reveal>
    </div>
  )
}

type HeroVariant = 'pergunta' | 'promessa' | 'numero'

export function Hero({ variant = 'pergunta' }: { variant?: HeroVariant }) {
  return (
    <section className="section" id="top" style={{ paddingTop: 80, paddingBottom: 64 }}>
      <div className="container">
        {variant === 'pergunta' && <HeroPergunta />}
      </div>
    </section>
  )
}

export function TrustStrip() {
  const items = [
    'Não cobramos antes de você usar',
    'Seus dados saem em CSV/JSON quando quiser',
    'Suporte por WhatsApp em horário comercial',
  ]
  return (
    <div className="container">
      <Reveal variant="stagger" className="trust-strip">
        {items.map((t, i) => (
          <div key={i} className="trust-strip__item">
            <span className="trust-strip__check" aria-hidden>
              <svg width="10" height="10" viewBox="0 0 12 12" fill="none">
                <path d="M2 6l3 3 5-6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </span>
            <span>{t}</span>
          </div>
        ))}
      </Reveal>
    </div>
  )
}

// Logos / oficina names listed below are illustrative until each piloto
// signs consent (CDC art. 37 + LGPD). Replace once we have written ok
// from each parceiro. Quantity claim ("23 oficinas") removed for now.
export function Pressure() {
  return (
    <section style={{ padding: '40px 0', borderTop: '1px solid var(--line)', borderBottom: '1px solid var(--line)' }}>
      <div className="container">
        <Reveal>
          <div style={{ textAlign: 'center', marginBottom: 24, fontSize: 13, color: 'var(--mute)' }}>
            Em piloto com oficinas em <strong style={{ color: 'var(--gunmetal)' }}>Porto Alegre e região</strong>
          </div>
        </Reveal>
        <Reveal variant="stagger" className="grid grid-cols-3 md:grid-cols-6 gap-8 items-center">
          {['Oficina Bento', 'Centro Auto Sarandi', 'Mec. do Cláudio', 'Auto-Elétrica POA', 'Garagem 24', 'Box 7 Tristeza'].map((s, i) => (
            <div key={i} style={{ fontSize: 13, color: 'var(--faint)', textAlign: 'center', fontWeight: 500, letterSpacing: '0.02em' }}>
              {s}
            </div>
          ))}
        </Reveal>
      </div>
    </section>
  )
}

/** "Veja em 60 segundos" — placeholder for a real product video. */
export function VideoTeaser() {
  return (
    <section id="demo-60s" style={{ padding: '64px 0', background: 'var(--surface-2)' }}>
      <div className="container-tight">
        <Reveal>
          <div style={{ textAlign: 'center', marginBottom: 24 }}>
            <div className="eyebrow" style={{ marginBottom: 12 }}>
              <span className="dot"></span>Veja em 60 segundos
            </div>
            <h2 className="h2" style={{ marginBottom: 8 }}>
              Da chegada do veículo ao Pix do cliente.
            </h2>
            <p style={{ fontSize: 14, color: 'var(--mute)' }}>
              Um vídeo curto mostrando o fluxo completo. Sem narração — só o produto.
            </p>
          </div>
        </Reveal>
        <Reveal delay={100}>
          <div
            className="card"
            style={{
              aspectRatio: '16 / 9',
              padding: 0,
              overflow: 'hidden',
              position: 'relative',
              background: 'linear-gradient(135deg, #1C1F23, #2A2E34)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
            }}
            role="button"
            aria-label="Reproduzir demo (em breve)"
          >
            <div
              style={{
                width: 64, height: 64, borderRadius: '50%',
                background: 'rgba(255,255,255,0.92)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                boxShadow: '0 8px 24px rgba(0,0,0,0.25)',
              }}
            >
              <svg width="22" height="22" viewBox="0 0 24 24" fill="#1C1F23">
                <path d="M8 5v14l11-7z" />
              </svg>
            </div>
            <div
              style={{
                position: 'absolute', bottom: 14, left: 16,
                color: 'rgba(255,255,255,0.85)', fontSize: 12,
                fontFamily: 'var(--mono)', letterSpacing: '0.04em',
              }}
            >
              demo · em breve
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  )
}
