'use client'

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { Modal } from './Modal'

interface ConfirmOptions {
  title?: string
  /** Body text — what the user is about to do. */
  message: string
  /** Defaults to "Confirmar". */
  confirmLabel?: string
  /** Defaults to "Cancelar". */
  cancelLabel?: string
  /** Visual variant of the confirm button. 'danger' uses red. */
  variant?: 'danger' | 'primary'
}

type ConfirmFn = (opts: ConfirmOptions) => Promise<boolean>

const ConfirmContext = createContext<ConfirmFn | null>(null)

/**
 * Wrap the app once in <ConfirmProvider>. Anywhere below it,
 *
 *   const confirm = useConfirm()
 *   if (!(await confirm({ message: 'Apagar?' }))) return
 *
 * replaces window.confirm with a real modal that matches the rest of the UI.
 */
export function ConfirmProvider({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false)
  const [opts, setOpts] = useState<ConfirmOptions | null>(null)
  // Stash the pending promise resolver so the modal's button can settle it.
  const resolverRef = useRef<((value: boolean) => void) | null>(null)

  const confirm = useCallback<ConfirmFn>((options) => {
    setOpts(options)
    setOpen(true)
    return new Promise<boolean>((resolve) => {
      resolverRef.current = resolve
    })
  }, [])

  const settle = useCallback((value: boolean) => {
    setOpen(false)
    const resolve = resolverRef.current
    resolverRef.current = null
    if (resolve) resolve(value)
  }, [])

  // Enter to confirm when modal is open and focus isn't in an input
  useEffect(() => {
    if (!open) return
    function onKey(e: KeyboardEvent) {
      if (e.key !== 'Enter') return
      const target = e.target as HTMLElement | null
      const tag = target?.tagName
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return
      e.preventDefault()
      settle(true)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, settle])

  return (
    <ConfirmContext.Provider value={confirm}>
      {children}
      <Modal
        open={open}
        onClose={() => settle(false)}
        title={opts?.title}
        size="sm"
        footer={
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => settle(false)}
              className="h-control-touch md:h-control px-3 border border-line bg-surface text-caption font-medium text-ink-12 rounded-md hover:border-ink-12 transition-colors"
            >
              {opts?.cancelLabel ?? 'Cancelar'}
            </button>
            <button
              type="button"
              onClick={() => settle(true)}
              autoFocus
              className={
                'h-control-touch md:h-control px-3 text-caption font-semibold rounded-md transition-colors ' +
                (opts?.variant === 'danger'
                  ? 'bg-red text-white hover:bg-red-deep'
                  : 'bg-ink-12 text-white hover:bg-ink-12')
              }
            >
              {opts?.confirmLabel ?? 'Confirmar'}
            </button>
          </div>
        }
      >
        {opts?.message && (
          <p className="text-body text-ink-11 leading-relaxed">{opts.message}</p>
        )}
      </Modal>
    </ConfirmContext.Provider>
  )
}

export function useConfirm(): ConfirmFn {
  const ctx = useContext(ConfirmContext)
  if (!ctx) {
    throw new Error('useConfirm must be used inside <ConfirmProvider>')
  }
  return ctx
}
