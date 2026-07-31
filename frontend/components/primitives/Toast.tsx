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
  /** Marked while the exit animation plays; removed 160ms later. */
  exiting?: boolean
}

interface ToastApi {
  show: (msg: string, opts?: Omit<Partial<ToastItem>, 'id' | 'message' | 'exiting'>) => void
  success: (msg: string, detail?: string) => void
  /** Public name stays `error` (CLAUDE.md rule 7); renders tone danger. */
  error: (msg: string, detail?: string) => void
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
    // Two-step exit: mark → animate out → remove (mk-toast-out, 150ms).
    setItems((prev) => prev.map((t) => (t.id === id ? { ...t, exiting: true } : t)))
    setTimeout(() => {
      setItems((prev) => prev.filter((t) => t.id !== id))
    }, 160)
  }, [])

  /** Pause auto-dismiss while hovered/focused (WCAG 2.2.1). */
  const pause = useCallback((id: number) => {
    const timer = timersRef.current.get(id)
    if (timer) {
      clearTimeout(timer)
      timersRef.current.delete(id)
    }
  }, [])

  const resume = useCallback(
    (item: ToastItem) => {
      if (item.exiting || !item.duration || item.duration <= 0) return
      if (timersRef.current.has(item.id)) return
      timersRef.current.set(
        item.id,
        setTimeout(() => dismiss(item.id), item.duration),
      )
    },
    [dismiss],
  )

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
      error: (msg, detail) => show(msg, { tone: 'danger', detail, duration: 6000 }),
      info: (msg, detail) => show(msg, { tone: 'info', detail }),
      dismiss,
    }),
    [show, dismiss],
  )

  return (
    <ToastContext.Provider value={api}>
      {children}
      <ToastViewport items={items} onDismiss={dismiss} onPause={pause} onResume={resume} />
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
  onPause,
  onResume,
}: {
  items: ToastItem[]
  onDismiss: (id: number) => void
  onPause: (id: number) => void
  onResume: (item: ToastItem) => void
}) {
  return (
    <div
      className="mk-toast-viewport"
      aria-live="polite"
      aria-relevant="additions"
    >
      {items.map((t) => (
        <ToastBubble
          key={t.id}
          item={t}
          onDismiss={() => onDismiss(t.id)}
          onPause={() => onPause(t.id)}
          onResume={() => onResume(t)}
        />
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

function ToastBubble({
  item,
  onDismiss,
  onPause,
  onResume,
}: {
  item: ToastItem
  onDismiss: () => void
  onPause: () => void
  onResume: () => void
}) {
  return (
    <div
      className={`mk-toast mk-toast--${item.tone}${item.exiting ? ' mk-toast--exit' : ''}`}
      role={item.tone === 'danger' ? 'alert' : 'status'}
      onMouseEnter={onPause}
      onMouseLeave={onResume}
      onFocus={onPause}
      onBlur={onResume}
    >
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
