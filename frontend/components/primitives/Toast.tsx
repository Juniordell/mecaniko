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
import type { Tone } from './tone'

type ToastTone = Extract<Tone, 'success' | 'danger' | 'info'>

interface ToastItem {
  id: number
  tone: ToastTone
  message: string
  /** Optional descriptive line shown below the message. */
  detail?: string
  /** Auto-dismiss after this many ms; 0 = sticky. Defaults to 3500. */
  duration?: number
}

interface ToastApi {
  show: (msg: string, opts?: Omit<Partial<ToastItem>, 'id' | 'message'>) => void
  success: (msg: string, detail?: string) => void
  danger: (msg: string, detail?: string) => void
  info: (msg: string, detail?: string) => void
  dismiss: (id: number) => void
}

const ToastContext = createContext<ToastApi | null>(null)

/**
 * Wrap the app in this provider once. Use `useToast()` anywhere below it
 * to fire snackbars without prop drilling.
 *
 * Toasts are aria-live, dismissible, and auto-stack bottom-right (or
 * bottom-center on mobile).
 */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([])
  const idRef = useRef(0)
  const timersRef = useRef<Map<number, ReturnType<typeof setTimeout>>>(new Map())

  const dismiss = useCallback((id: number) => {
    const timer = timersRef.current.get(id)
    if (timer) {
      clearTimeout(timer)
      timersRef.current.delete(id)
    }
    setItems((prev) => prev.filter((t) => t.id !== id))
  }, [])

  const show = useCallback<ToastApi['show']>(
    (message, opts) => {
      idRef.current += 1
      const id = idRef.current
      const item: ToastItem = {
        id,
        message,
        tone: opts?.tone ?? 'success',
        detail: opts?.detail,
        duration: opts?.duration ?? 3500,
      }
      setItems((prev) => [...prev, item])
      if (item.duration && item.duration > 0) {
        const timer = setTimeout(() => dismiss(id), item.duration)
        timersRef.current.set(id, timer)
      }
    },
    [dismiss],
  )

  useEffect(() => {
    const timers = timersRef.current
    return () => {
      timers.forEach((t) => clearTimeout(t))
      timers.clear()
    }
  }, [])

  const api = useMemo<ToastApi>(
    () => ({
      show,
      success: (msg, detail) => show(msg, { tone: 'success', detail }),
      danger: (msg, detail) => show(msg, { tone: 'danger', detail, duration: 6000 }),
      info: (msg, detail) => show(msg, { tone: 'info', detail }),
      dismiss,
    }),
    [show, dismiss],
  )

  return (
    <ToastContext.Provider value={api}>
      {children}
      <ToastViewport items={items} onDismiss={dismiss} />
    </ToastContext.Provider>
  )
}

export function useToast(): ToastApi {
  const ctx = useContext(ToastContext)
  if (!ctx) {
    throw new Error('useToast must be used inside <ToastProvider>')
  }
  return ctx
}

function ToastViewport({
  items,
  onDismiss,
}: {
  items: ToastItem[]
  onDismiss: (id: number) => void
}) {
  return (
    <div
      className="mk-toast-viewport"
      aria-live="polite"
      aria-relevant="additions"
    >
      {items.map((t) => (
        <ToastBubble key={t.id} item={t} onDismiss={() => onDismiss(t.id)} />
      ))}
    </div>
  )
}

const ICONS: Record<ToastTone, ReactNode> = {
  success: (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
      <path d="M5 13l4 4L19 7" />
    </svg>
  ),
  danger: (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="9" />
      <path d="M12 8v5M12 16.5h.01" />
    </svg>
  ),
  info: (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="9" />
      <path d="M12 8h.01M11 12h1v5h1" />
    </svg>
  ),
}

function ToastBubble({ item, onDismiss }: { item: ToastItem; onDismiss: () => void }) {
  return (
    <div className={`mk-toast mk-toast--${item.tone}`} role="status">
      <span className="mk-toast__icon" aria-hidden>
        {ICONS[item.tone]}
      </span>
      <div className="mk-toast__body">
        <div className="mk-toast__msg">{item.message}</div>
        {item.detail && <div className="mk-toast__detail">{item.detail}</div>}
      </div>
      <button
        type="button"
        onClick={onDismiss}
        aria-label="Fechar notificação"
        className="mk-toast__close"
      >
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
          <line x1="6" y1="6" x2="18" y2="18" />
          <line x1="18" y1="6" x2="6" y2="18" />
        </svg>
      </button>
    </div>
  )
}
