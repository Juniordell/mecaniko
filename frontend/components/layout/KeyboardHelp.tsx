'use client'

import { useEffect, useState } from 'react'
import { Modal } from '@/components/primitives/Modal'

interface Shortcut {
  keys: string[]
  label: string
}

interface Group {
  title: string
  items: Shortcut[]
}

const groupsFor = (mod: string): Group[] => [
  {
    title: 'Geral',
    items: [
      { keys: ['?'], label: 'Mostrar atalhos' },
      { keys: [mod, 'K'], label: 'Buscar OS, cliente, peça' },
      { keys: ['Esc'], label: 'Fechar modal / drawer' },
    ],
  },
]

/**
 * Keyboard shortcut cheat-sheet. Press `?` anywhere (outside an input)
 * to open. Lives in the (app) layout so it's available across the app.
 */
export function KeyboardHelp() {
  const [open, setOpen] = useState(false)
  const [isMac, setIsMac] = useState(true)

  useEffect(() => {
    setIsMac(/Mac|iPhone|iPad/i.test(navigator.platform || navigator.userAgent))
  }, [])

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key !== '?') return
      const target = e.target as HTMLElement | null
      if (!target) return
      const tag = target.tagName
      const editable = target.isContentEditable
      if (editable || tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return
      e.preventDefault()
      setOpen(true)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  return (
    <Modal
      open={open}
      onClose={() => setOpen(false)}
      title="Atalhos de teclado"
      subtitle="Aperte ? a qualquer momento para abrir esta janela."
      size="md"
    >
      <div className="flex flex-col gap-5">
        {groupsFor(isMac ? '⌘' : 'Ctrl').map((group) => (
          <div key={group.title}>
            <p className="text-micro font-semibold text-ink-7 uppercase mb-2">
              {group.title}
            </p>
            <div className="flex flex-col gap-1.5">
              {group.items.map((s) => (
                <div
                  key={s.label}
                  className="flex items-center justify-between gap-3 py-1.5 border-b border-line-soft last:border-b-0"
                >
                  <span className="text-body text-ink-11">{s.label}</span>
                  <span className="flex items-center gap-1 shrink-0">
                    {s.keys.map((k, i) => (
                      <kbd
                        key={i}
                        className="font-mono text-meta px-1.5 py-0.5 bg-surface-2 border border-line rounded-mk-sm text-ink-11 min-w-[22px] text-center inline-block"
                      >
                        {k}
                      </kbd>
                    ))}
                  </span>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </Modal>
  )
}
