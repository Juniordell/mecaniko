'use client'

import { useEffect, type RefObject } from 'react'

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), ' +
  'select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'

/**
 * Shared focus-trap engine for overlay primitives (Modal, Drawer — and
 * nothing else: page content never traps focus).
 *
 * While `active`:
 * - moves focus into the panel on mount ([data-autofocus] target if
 *   present, else first focusable, else the panel itself — give the
 *   panel tabIndex={-1} so this fallback works),
 * - keeps Tab / Shift+Tab cycling inside the panel,
 * - restores focus to the previously-focused element on unmount, so the
 *   trigger button regains focus when the overlay closes (WCAG 2.4.3).
 *
 * Escape handling and scroll-locking stay in the overlay component —
 * they're policy, not trapping.
 */
export function useFocusTrap(ref: RefObject<HTMLElement | null>, active: boolean) {
  useEffect(() => {
    if (!active) return
    const node = ref.current
    if (!node) return
    const previouslyFocused = document.activeElement as HTMLElement | null

    const focusables = () =>
      Array.from(node.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(
        // offsetParent is null for display:none subtrees; keep the check
        // cheap — fixed-position children are rare inside a panel.
        (el) => el.offsetParent !== null || el === document.activeElement,
      )

    const autofocus = node.querySelector<HTMLElement>('[data-autofocus]')
    ;(autofocus ?? focusables()[0] ?? node).focus()

    function onKeyDown(e: KeyboardEvent) {
      if (e.key !== 'Tab') return
      const els = focusables()
      if (els.length === 0) {
        e.preventDefault()
        return
      }
      const first = els[0]
      const last = els[els.length - 1]
      const current = document.activeElement
      if (e.shiftKey && (current === first || current === node)) {
        e.preventDefault()
        last.focus()
      } else if (!e.shiftKey && current === last) {
        e.preventDefault()
        first.focus()
      }
    }

    node.addEventListener('keydown', onKeyDown)
    return () => {
      node.removeEventListener('keydown', onKeyDown)
      previouslyFocused?.focus?.()
    }
  }, [ref, active])
}
