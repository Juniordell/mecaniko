'use client'

import { useCallback, useRef, useState } from 'react'
import { RevealV2 } from './Reveal'

const BEFORE_ITEMS = [
  { txt: 'Caderno físico, perde-se a folha', tone: 'mute' as const },
  { txt: 'Cliente liga 3x para saber preço', tone: 'mute' as const },
  { txt: 'Orçamento por foto de PDF no WhatsApp', tone: 'mute' as const },
  { txt: 'Cotação por telefone, 2 horas', tone: 'mute' as const },
  { txt: 'Pix copiado e colado, manual', tone: 'mute' as const },
  { txt: 'Cliente esquece a revisão', tone: 'mute' as const },
]
const AFTER_ITEMS = [
  { txt: 'OS digital com foto e voz', tone: 'on' as const },
  { txt: 'Status no WhatsApp em tempo real', tone: 'on' as const },
  { txt: 'Aprovação item por item, 3 toques', tone: 'on' as const },
  { txt: 'Cotação automática em 4 fornecedores', tone: 'on' as const },
  { txt: 'Pix gerado na aprovação', tone: 'on' as const },
  { txt: 'Lembrete automático aos 90 dias', tone: 'on' as const },
]

export function Compare() {
  const [split, setSplit] = useState(50)
  const wrapRef = useRef<HTMLDivElement>(null)
  const isDraggingRef = useRef(false)

  const setFromClient = useCallback((clientX: number) => {
    const el = wrapRef.current
    if (!el) return
    const rect = el.getBoundingClientRect()
    const pct = ((clientX - rect.left) / rect.width) * 100
    setSplit(Math.max(0, Math.min(100, pct)))
  }, [])

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    isDraggingRef.current = true
    ;(e.target as HTMLElement).setPointerCapture(e.pointerId)
    setFromClient(e.clientX)
  }
  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDraggingRef.current) return
    setFromClient(e.clientX)
  }
  const onPointerUp = () => { isDraggingRef.current = false }

  return (
    <section className="v2-section" style={{ background: 'var(--v2-surface-2)' }}>
      <div className="v2-container">
        <RevealV2 style={{ textAlign: 'center', marginBottom: 48, maxWidth: 720, marginLeft: 'auto', marginRight: 'auto' }}>
          <span className="v2-eyebrow">
            <span className="v2-eyebrow__pulse" aria-hidden />
            Antes vs Depois
          </span>
          <h2 className="v2-h1" style={{ marginTop: 8 }}>
            Arraste pra ver a diferença.
          </h2>
          <p className="v2-lede" style={{ marginTop: 16 }}>
            A mesma oficina, no mesmo dia. À esquerda como ainda é em muita oficina.
            À direita com o Mecaniko.
          </p>
        </RevealV2>

        <RevealV2>
          <div
            ref={wrapRef}
            className="v2-compare"
            style={{ ['--split' as never]: `${split}%` }}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerCancel={onPointerUp}
            role="slider"
            aria-label="Comparativo antes e depois"
            aria-valuenow={Math.round(split)}
            aria-valuemin={0}
            aria-valuemax={100}
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'ArrowLeft') setSplit((s) => Math.max(0, s - 5))
              if (e.key === 'ArrowRight') setSplit((s) => Math.min(100, s + 5))
            }}
          >
            <span className="v2-compare__label v2-compare__label--left">Caderno</span>
            <span className="v2-compare__label v2-compare__label--right">Mecaniko</span>

            <div className="v2-compare__pane v2-compare__pane--before">
              <ChaosList items={BEFORE_ITEMS} />
            </div>
            <div className="v2-compare__pane v2-compare__pane--after">
              <OrderList items={AFTER_ITEMS} />
            </div>

            <div className="v2-compare__handle" aria-hidden />
          </div>
        </RevealV2>
      </div>
    </section>
  )
}

function ChaosList({ items }: { items: Array<{ txt: string; tone: 'mute' }> }) {
  return (
    <div style={{ width: '100%', maxWidth: 480, padding: 12 }}>
      {items.map((it, i) => (
        <div key={i} style={{
          display: 'flex', alignItems: 'center', gap: 10,
          padding: '10px 12px', marginBottom: 6,
          background: 'rgba(28,31,35,0.04)', border: '1px dashed rgba(28,31,35,0.12)',
          borderRadius: 6, fontSize: 13, color: 'var(--v2-ink-8)',
          transform: i % 2 === 0 ? 'rotate(-0.3deg)' : 'rotate(0.4deg)',
        }}>
          <span style={{ fontSize: 14 }}>✗</span>
          <span>{it.txt}</span>
        </div>
      ))}
    </div>
  )
}

function OrderList({ items }: { items: Array<{ txt: string; tone: 'on' }> }) {
  return (
    <div style={{ width: '100%', maxWidth: 480, padding: 12 }}>
      {items.map((it, i) => (
        <div key={i} style={{
          display: 'flex', alignItems: 'center', gap: 10,
          padding: '10px 12px', marginBottom: 6,
          background: '#fff', border: '1px solid var(--v2-line)',
          borderRadius: 8, fontSize: 13, color: 'var(--v2-ink-12)',
          fontWeight: 500,
          boxShadow: '0 1px 2px rgba(28,31,35,0.04)',
        }}>
          <span style={{
            width: 18, height: 18, borderRadius: '50%',
            background: 'rgba(22,163,74,0.12)', color: '#14532D',
            display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
            flexShrink: 0,
          }}>
            <svg width="11" height="11" viewBox="0 0 12 12" fill="none">
              <path d="M2 6l3 3 5-6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </span>
          <span>{it.txt}</span>
        </div>
      ))}
    </div>
  )
}
