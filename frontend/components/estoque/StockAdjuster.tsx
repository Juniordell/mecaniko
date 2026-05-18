'use client'

/**
 * Stock +/- control (design rewrite Phase 3, 2026-05-16). Two sizes:
 * - 'sm'    : dense desktop table-action pair (no qty shown inline)
 * - 'touch' : 44px mobile control with the quantity between the buttons
 *
 * aria-labels "Diminuir 1" / "Adicionar 1" are a frozen contract
 * (e2e/smoke.spec.ts). Pure presentation — callers own the mutation.
 */
interface StockAdjusterProps {
  quantidade: number
  minima: number
  baixo: boolean
  busy: boolean
  onDec: () => void
  onInc: () => void
  size: 'sm' | 'touch'
}

export function StockAdjuster({
  quantidade,
  minima,
  baixo,
  busy,
  onDec,
  onInc,
  size,
}: StockAdjusterProps) {
  if (size === 'sm') {
    const btn =
      'h-control-sm w-7 text-caption font-semibold border border-line bg-surface text-ink-7 rounded-mk-md hover:border-ink-12 hover:text-ink-12 transition-colors disabled:opacity-40'
    return (
      <>
        <button
          onClick={onDec}
          disabled={busy || quantidade === 0}
          aria-label="Diminuir 1"
          className={btn}
        >
          −
        </button>
        <button onClick={onInc} disabled={busy} aria-label="Adicionar 1" className={btn}>
          +
        </button>
      </>
    )
  }

  const btn =
    'h-control-touch w-control-touch text-h2 font-semibold border border-line bg-surface text-ink-9 rounded-mk-md hover:border-ink-12 disabled:opacity-40'
  return (
    <div className="flex items-center gap-1.5">
      <button
        onClick={onDec}
        disabled={busy || quantidade === 0}
        className={btn}
        aria-label="Diminuir 1"
      >
        −
      </button>
      <div className="text-center min-w-[44px]">
        <div className={'num text-h3 font-bold ' + (baixo ? 'text-orange' : 'text-ink-12')}>
          {quantidade}
        </div>
        {minima > 0 && (
          <div className="num text-meta text-ink-7 leading-none">/{minima}</div>
        )}
      </div>
      <button
        onClick={onInc}
        disabled={busy}
        className={btn}
        aria-label="Adicionar 1"
      >
        +
      </button>
    </div>
  )
}
