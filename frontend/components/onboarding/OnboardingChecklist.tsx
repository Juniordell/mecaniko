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

  return (
    <div
      role="region"
      aria-label="Checklist de onboarding"
      className="bg-surface border border-line rounded-mk-lg shadow-mk-xs overflow-hidden mx-4 md:mx-7 mt-4 md:mt-5"
    >
      <div className="flex items-start justify-between gap-3 p-4 border-b border-line-soft">
        <div className="min-w-0">
          <p className="text-section font-semibold text-ink-12">
            {allDone ? 'Tudo pronto!' : 'Comece sua oficina'}
          </p>
          <p className="text-caption text-ink-7 mt-0.5">
            {allDone
              ? 'Você completou os 6 passos. Clique em concluir pra esconder este card.'
              : `${data.items.filter((i) => i.done).length} de ${data.items.length} passos concluídos`}
          </p>
        </div>
        <button
          type="button"
          onClick={handleDismiss}
          disabled={busy}
          className="text-micro text-ink-7 hover:text-ink-12 px-2 py-1 rounded-mk-sm shrink-0"
          aria-label={allDone ? 'Concluir e esconder' : 'Esconder checklist'}
        >
          {allDone ? 'Concluir' : 'Esconder'}
        </button>
      </div>

      {/* Progress bar */}
      <div className="h-1 bg-ink-2 relative">
        <div
          className="h-full bg-accent transition-all duration-300"
          style={{ width: `${data.progress}%` }}
          aria-hidden="true"
        />
      </div>

      <ul className="divide-y divide-line-soft">
        {data.items.map((item) => (
          <li key={item.key} className="px-4 py-3 flex items-center gap-3">
            <span
              aria-hidden="true"
              className={
                'shrink-0 w-5 h-5 rounded-full flex items-center justify-center ' +
                (item.done
                  ? 'bg-green text-white'
                  : 'border-2 border-ink-4 bg-surface')
              }
            >
              {item.done && (
                <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
                  <path
                    d="M2.5 6.2L5 8.7L9.5 4"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              )}
            </span>

            <div className="flex-1 min-w-0">
              <p
                className={
                  'text-body font-medium ' +
                  (item.done ? 'text-ink-7 line-through' : 'text-ink-12')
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
                className="btn btn--ghost btn--sm shrink-0"
              >
                {item.cta_label}
              </Link>
            )}
          </li>
        ))}
      </ul>
    </div>
  )
}
