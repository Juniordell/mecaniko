'use client'

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { useInView } from '@/hooks/useInView'

interface RevealProps {
  children: ReactNode
  /** Pass-through className. */
  className?: string
  /** Delay in ms before the reveal kicks in. Useful when chaining sibling reveals. */
  delay?: number
  /** Use `'stagger'` to fade in direct children one after another (~80ms per child). */
  variant?: 'self' | 'stagger'
  /** Inline style overrides. */
  style?: CSSProperties
  as?: 'div' | 'section' | 'header' | 'span'
}

/**
 * Wraps content in a fade-in-up reveal triggered when the element first
 * scrolls into view. Add to section headings, card grids, hero blocks.
 *
 * Robustness model:
 *   - SSR renders bare `.reveal` / `.reveal-stagger` (no .is-armed)
 *     → CSS is a no-op → content is always visible to crawlers and
 *     no-JS users.
 *   - On client mount we wait one animation frame; if the
 *     IntersectionObserver hasn't already marked the element as seen
 *     (i.e. it's still below the fold), we add `.is-armed` to hide it.
 *     Elements already in viewport never arm — no flash.
 *   - When the observer fires, `.is-in` is added and CSS animates in.
 *
 * Honors prefers-reduced-motion via the global rule in app/globals.css.
 */
export function Reveal({
  children,
  className = '',
  delay,
  variant = 'self',
  style,
  as = 'div',
}: RevealProps) {
  const [ref, seen] = useInView<HTMLDivElement>()
  const [armed, setArmed] = useState(false)
  const seenRef = useRef(seen)
  seenRef.current = seen

  useEffect(() => {
    // Wait one frame so the IntersectionObserver inside useInView has a
    // chance to fire for elements that are already in the viewport.
    // Only arm (hide) the ones that are still off-screen — elements
    // visible from the start skip the animation entirely.
    const r = requestAnimationFrame(() => {
      if (!seenRef.current) setArmed(true)
    })
    return () => cancelAnimationFrame(r)
  }, [])

  const cls = [
    variant === 'stagger' ? 'reveal-stagger' : 'reveal',
    armed ? 'is-armed' : '',
    armed && seen ? 'is-in' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ')

  const finalStyle: CSSProperties | undefined =
    delay !== undefined ? { ...style, transitionDelay: `${delay}ms` } : style

  const Tag = as
  return (
    <Tag ref={ref as never} className={cls} style={finalStyle}>
      {children}
    </Tag>
  )
}
