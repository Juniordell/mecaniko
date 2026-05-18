'use client'

import { useState } from 'react'
import Link from 'next/link'
import { dismissOnboarding } from '@/lib/api'
import { useOnboarding, mutateOnboarding } from '@/lib/cache'
import { useConfirm } from '@/components/primitives/Confirm'

/**
 * Checklist persistente no topo do /os pra admins novos. Some quando o
 * usuário clica "Concluir" (depois de 100%) ou "Esconder" (antes). Backend
 * grava `oficinas.onboarding_completed_at`. Não-admin nunca vê.
 */
export function OnboardingChecklist() {
  const { data, isLoading } = useOnboarding()
  const [busy, setBusy] = useState(false)
  const confirm = useConfirm()

  if (isLoading || !data) return null
  if (!data.visible) return null
  if (data.dismissed) return null

  const allDone = data.progress === 100

  async function handleDismiss() {
    if (!allDone) {
      const ok = await confirm({
        title: 'Esconder checklist',
        message: 'Você pode pedir pra mostrar de novo via suporte. As tarefas que ainda faltam ficam pendentes.',
        confirmLabel: 'Esconder',
      })
      if (!ok) return
    }
    setBusy(true)
    try {
      await dismissOnboarding()
      void mutateOnboarding()
    } finally {
      setBusy(false)
    }
  }

  const doneCount = data.items.filter((i) => i.done).length
  const nextIdx = data.items.findIndex((i) => !i.done)

  // Progress ring geometry — r=15.5, C = 2πr ≈ 97.39
  const C = 2 * Math.PI * 15.5
  const dash = C * (1 - data.progress / 100)

  return (
    <div
      role="region"
      aria-label="Primeiros passos"
      className="bg-surface border border-line rounded-mk-lg shadow-mk-sm overflow-hidden mx-4 md:mx-7 mt-4 md:mt-5"
    >
      {/* Accent header band — gives the card its own identity, distinct
          from the operational tables below. Turns green when complete. */}
      <div
        className={
          'flex items-center gap-3.5 p-4 ' +
          (allDone ? 'bg-green-soft' : 'bg-accent-soft')
        }
      >
        <span
          aria-hidden="true"
          className={
            'shrink-0 w-9 h-9 rounded-mk-md flex items-center justify-center ' +
            (allDone ? 'bg-green text-white' : 'bg-accent text-ink-12')
          }
        >
          {allDone ? (
            <svg width="18" height="18" viewBox="0 0 20 20" fill="none">
              <path d="M4 10.5L8 14.5L16 6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          ) : (
            <svg width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
              <path d="M10 13.5c-2.2 1.6-4.5 1.6-4.5 1.6s0-2.3 1.6-4.5m2.9 2.9c4-2.9 4.6-7.3 4.6-9.5 0-.3-.2-.5-.5-.5-2.2 0-6.6.6-9.5 4.6m4.9 4.9L5.5 9.4m4.9 4.9 1 3.1m-5.9-9 -3.1-1" />
              <circle cx="12" cy="8" r="1.4" />
            </svg>
          )}
        </span>

        <div className="min-w-0 flex-1">
          <p className="text-section font-semibold text-ink-12">
            {allDone ? 'Tudo pronto' : 'Primeiros passos'}
          </p>
          <p className={'text-caption mt-0.5 ' + (allDone ? 'text-green-deep' : 'text-accent-deep')}>
            {allDone
              ? 'Você configurou o essencial da sua oficina.'
              : 'Configure o essencial em poucos minutos.'}
          </p>
        </div>

        {/* Progress ring */}
        <div
          className="relative shrink-0 w-11 h-11"
          role="img"
          aria-label={`${data.progress}% concluído`}
        >
          <svg viewBox="0 0 36 36" className="w-11 h-11 -rotate-90">
            <circle cx="18" cy="18" r="15.5" fill="none" strokeWidth="3.5"
              className={allDone ? 'text-green/30' : 'text-ink-12/10'} stroke="currentColor" />
            <circle cx="18" cy="18" r="15.5" fill="none" strokeWidth="3.5"
              strokeLinecap="round" className={allDone ? 'text-green' : 'text-accent'}
              stroke="currentColor" strokeDasharray={C}
              strokeDashoffset={dash}
              style={{ transition: 'stroke-dashoffset 400ms ease' }} />
          </svg>
          <span className="absolute inset-0 flex items-center justify-center text-micro font-semibold text-ink-12">
            {data.progress}%
          </span>
        </div>
      </div>

      <ul>
        {data.items.map((item, idx) => {
          const isNext = idx === nextIdx
          return (
            <li
              key={item.key}
              className={
                'flex items-start gap-3 px-4 py-3 border-t border-line-soft ' +
                (isNext ? 'bg-accent-soft/40' : '')
              }
            >
              <span
                aria-hidden="true"
                className={
                  'shrink-0 w-6 h-6 rounded-full flex items-center justify-center text-caption font-semibold ' +
                  (item.done
                    ? 'bg-green text-white'
                    : isNext
                    ? 'bg-accent text-ink-12'
                    : 'border border-ink-4 bg-surface text-ink-7')
                }
              >
                {item.done ? (
                  <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
                    <path d="M2.5 6.2L5 8.7L9.5 4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                ) : (
                  idx + 1
                )}
              </span>

              <div className="flex-1 min-w-0">
                {isNext && (
                  <p className="text-meta font-semibold text-accent-deep mb-0.5">
                    Próximo passo
                  </p>
                )}
                <p
                  className={
                    'text-body font-medium ' +
                    (item.done ? 'text-ink-7' : 'text-ink-12')
                  }
                >
                  {item.label}
                </p>
                {!item.done && (
                  <p className="text-micro text-ink-7 mt-0.5">{item.description}</p>
                )}
              </div>

              {!item.done && (
                <Link
                  href={item.cta_href}
                  className={
                    'shrink-0 self-center btn btn--sm ' +
                    (isNext ? 'btn--primary' : 'btn--ghost')
                  }
                >
                  {item.cta_label}
                </Link>
              )}
            </li>
          )
        })}
      </ul>

      <div className="flex items-center justify-between gap-3 px-4 py-3 border-t border-line bg-surface-2">
        <p className="text-caption text-ink-7 min-w-0">
          {allDone
            ? 'Tudo certo — pode esconder este card.'
            : `${doneCount} de ${data.items.length} passos concluídos`}
        </p>
        <button
          type="button"
          onClick={handleDismiss}
          disabled={busy}
          className={'shrink-0 btn btn--sm ' + (allDone ? 'btn--accent' : 'btn--quiet')}
          aria-label={allDone ? 'Concluir e esconder' : 'Esconder checklist'}
        >
          {allDone ? 'Concluir' : 'Esconder'}
        </button>
      </div>
    </div>
  )
}
