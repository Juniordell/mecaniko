'use client'

import { useEffect, useState } from 'react'

export type Theme = 'light' | 'dark'

/**
 * Opt-in app theme. Light is the default so first paint stays light and the
 * saved choice applies after mount; persisted per browser in localStorage.
 * The app shell renders `data-theme={theme}`, which the dark token block in
 * globals.css is scoped to (never <html>, so the landing page is unaffected).
 */
export function useAppTheme() {
  const [theme, setTheme] = useState<Theme>('light')

  useEffect(() => {
    const saved = localStorage.getItem('mecaniko_theme')
    if (saved === 'dark' || saved === 'light') setTheme(saved)
  }, [])

  const toggleTheme = () =>
    setTheme((t) => {
      const next: Theme = t === 'dark' ? 'light' : 'dark'
      try {
        localStorage.setItem('mecaniko_theme', next)
      } catch {
        /* private mode — theme just won't persist */
      }
      return next
    })

  return { theme, toggleTheme }
}
