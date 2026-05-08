'use client'

import { useEffect, useRef, useState } from 'react'

/**
 * Sets `data-in="true"` once the element enters the viewport. Used by the
 * landing page to reveal sections on scroll without pulling in a library.
 *
 * - Fires only once (set-and-forget) so animations don't retrigger
 *   when the user scrolls back up.
 * - `rootMargin: -80px` means we trigger when the element is ~80px past
 *   the bottom of the viewport — feels "in view" rather than "right at
 *   the very edge".
 * - Falls back to immediate-reveal in the SSR pass and when
 *   IntersectionObserver isn't available.
 */
export function useInView<T extends HTMLElement>(rootMargin = '-80px') {
  const ref = useRef<T>(null)
  const [seen, setSeen] = useState(false)

  useEffect(() => {
    if (seen) return
    const el = ref.current
    if (!el) return
    if (typeof IntersectionObserver === 'undefined') {
      setSeen(true)
      return
    }
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setSeen(true)
          io.disconnect()
        }
      },
      { rootMargin },
    )
    io.observe(el)
    return () => io.disconnect()
  }, [seen, rootMargin])

  return [ref, seen] as const
}
