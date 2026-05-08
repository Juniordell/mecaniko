'use client'

import { useEffect, useRef, useState } from 'react'
import { RevealV2 } from './Reveal'

interface Stat {
  target: number
  unit?: string
  label: string
  sub: string
}

const STATS: Stat[] = [
  {
    target: 30,
    unit: 'horas',
    label: 'Economizadas por mês',
    sub: 'Tempo que ia em telefone, agora vira OS.',
  },
  {
    target: 8,
    unit: 'minutos',
    label: 'Onboarding completo',
    sub: 'O mecânico abre OS no mesmo dia.',
  },
  {
    target: 3,
    unit: 'toques',
    label: 'Aprovação do cliente',
    sub: 'Item por item, no WhatsApp.',
  },
]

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

function BigStat({ stat }: { stat: Stat }) {
  const [ref, value] = useCountUp(stat.target)
  return (
    <div className="v2-bignum">
      <div ref={ref} className="v2-bignum__value">
        <span>{value}</span>
        {stat.unit && <span className="v2-bignum__unit">{stat.unit}</span>}
      </div>
      <div className="v2-bignum__label">{stat.label}</div>
      <div className="v2-bignum__sub">{stat.sub}</div>
    </div>
  )
}

export function BigNumbers() {
  return (
    <section className="v2-section" id="numeros">
      <div className="v2-container">
        <RevealV2 style={{ textAlign: 'center', marginBottom: 56, maxWidth: 720, marginLeft: 'auto', marginRight: 'auto' }}>
          <span className="v2-eyebrow">
            <span className="v2-eyebrow__pulse" aria-hidden />
            Resultados
          </span>
          <h2 className="v2-h1" style={{ marginTop: 8 }}>
            Três números que mudam o jogo.
          </h2>
          <p className="v2-lede" style={{ marginTop: 16 }}>
            Estimativas conservadoras baseadas em benchmarks do setor automotivo brasileiro.
            Sua realidade pode ser ainda melhor.
          </p>
        </RevealV2>

        <RevealV2>
          <div className="v2-bignum-grid">
            {STATS.map((s, i) => (
              <BigStat key={i} stat={s} />
            ))}
          </div>
        </RevealV2>
      </div>
    </section>
  )
}
