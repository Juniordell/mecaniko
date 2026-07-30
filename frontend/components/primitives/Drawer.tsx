'use client'

import { useEffect, useId, useRef, type ReactNode } from 'react'
import { useFocusTrap } from './useFocusTrap'
import { Icon } from './Icon'

interface DrawerProps {
  open: boolean
  onClose: () => void
  /** Small mono eyebrow above the title (e.g. "OS #1042"). */
  eyebrow?: ReactNode
  title: ReactNode
  children: ReactNode
  /** Optional action bar pinned to the bottom. */
  footer?: ReactNode
}

/**
 * Canonical right-side drawer (full-screen on mobile, 480px on desktop —
 * `.drawer` family in globals.css). Replaces the hand-rolled OSDrawer
 * shell: same look, but with the focus trap, focus restore, and
 * aria-labelledby the hand-rolled version never had.
 *
 * Escape, backdrop click, and the X all close. Content sections should
 * use `.drawer__sec` / `.drawer__sec-title` inside `children`.
 */
export function Drawer({ open, onClose, eyebrow, title, children, footer }: DrawerProps) {
  const panelRef = useRef<HTMLDivElement>(null)
  const titleId = useId()
  useFocusTrap(panelRef, open)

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

  return (
    <>
      <div className="drawer-bg" onMouseDown={onClose} />
      <div
        ref={panelRef}
        tabIndex={-1}
        className="drawer"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
      >
        <div className="drawer__head">
          <div className="drawer__head-meta">
            {eyebrow && <div className="drawer__id">{eyebrow}</div>}
            <h2 className="drawer__title" id={titleId}>
              {title}
            </h2>
          </div>
          <button type="button" onClick={onClose} className="icon-btn" aria-label="Fechar">
            <Icon name="x" size={14} />
          </button>
        </div>
        <div className="drawer__body">{children}</div>
        {footer && <div className="drawer__foot">{footer}</div>}
      </div>
    </>
  )
}
