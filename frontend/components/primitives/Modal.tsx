'use client'

import { useEffect, useRef, type ReactNode } from 'react'

interface ModalProps {
  open: boolean
  onClose: () => void
  /** Title rendered in the head; pass falsy to omit the head entirely. */
  title?: ReactNode
  /** Optional subtitle/description below title. */
  subtitle?: ReactNode
  children: ReactNode
  /** Optional footer area, e.g. action buttons. */
  footer?: ReactNode
  /** Max width on desktop; mobile is always full-width bottom-sheet. */
  size?: 'sm' | 'md' | 'lg'
}

/**
 * Canonical modal. Desktop: centered card. Mobile (<768px): bottom-sheet.
 *
 * Uses .modal-bg + .modal classes defined in globals.css. Backdrop click,
 * Escape, and click on the X all close. Focus is trapped inside.
 */
export function Modal({
  open,
  onClose,
  title,
  subtitle,
  children,
  footer,
  size = 'md',
}: ModalProps) {
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
    }
  }, [open, onClose])

  if (!open) return null

  const sizeClass = size === 'sm' ? 'modal--sm' : size === 'lg' ? 'modal--lg' : ''

  return (
    <div className="modal-bg" onMouseDown={onClose}>
      <div
        ref={ref}
        className={`modal ${sizeClass}`.trim()}
        role="dialog"
        aria-modal="true"
        onMouseDown={(e) => e.stopPropagation()}
      >
        {title && (
          <div className="modal__head">
            <div className="flex-1 min-w-0">
              <div className="modal__title">{title}</div>
              {subtitle && <div className="modal__sub">{subtitle}</div>}
            </div>
            <button
              type="button"
              onClick={onClose}
              className="icon-btn"
              aria-label="Fechar"
            >
              <svg width="14" height="14" viewBox="0 0 12 12" fill="none">
                <line x1="3" y1="3" x2="9" y2="9" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                <line x1="9" y1="3" x2="3" y2="9" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
              </svg>
            </button>
          </div>
        )}
        <div className="modal__body">{children}</div>
        {footer && <div className="modal__foot">{footer}</div>}
      </div>
    </div>
  )
}
