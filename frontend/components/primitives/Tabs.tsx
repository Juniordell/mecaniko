'use client'

import {
  createContext,
  useContext,
  useId,
  useRef,
  type KeyboardEvent,
  type ReactNode,
} from 'react'

export interface TabItem<T extends string = string> {
  value: T
  label: ReactNode
  /** Always-visible bucket count (Pipedrive-style), not only-when-active. */
  count?: number
}

const TabsCtx = createContext<{ baseId: string; value: string } | null>(null)

interface TabsProps<T extends string> {
  items: TabItem<T>[]
  value: T
  onChange: (value: T) => void
  /** Accessible name for the tablist, e.g. "Filtrar pedidos". */
  'aria-label': string
  className?: string
  /** TabPanel children (rendered after the tablist). */
  children?: ReactNode
}

/**
 * Real tabs — replaces the raw `.tabs`/`.tab` button rows (clientes,
 * pedidos) that had no tablist semantics and no keyboard support.
 *
 * WAI-ARIA tabs pattern with automatic activation: roving tabindex,
 * Left/Right/Home/End move + select. Compose with `<TabPanel value=…>`
 * children; panels render only while active.
 */
export function Tabs<T extends string>({
  items,
  value,
  onChange,
  className = '',
  children,
  ...rest
}: TabsProps<T>) {
  const baseId = useId()
  const listRef = useRef<HTMLDivElement>(null)

  function onKeyDown(e: KeyboardEvent<HTMLDivElement>) {
    const idx = items.findIndex((t) => t.value === value)
    let next = -1
    if (e.key === 'ArrowRight') next = (idx + 1) % items.length
    else if (e.key === 'ArrowLeft') next = (idx - 1 + items.length) % items.length
    else if (e.key === 'Home') next = 0
    else if (e.key === 'End') next = items.length - 1
    if (next === -1) return
    e.preventDefault()
    const target = items[next].value
    onChange(target)
    listRef.current
      ?.querySelector<HTMLElement>(`[data-tabvalue="${target}"]`)
      ?.focus()
  }

  return (
    <TabsCtx.Provider value={{ baseId, value }}>
      <div
        ref={listRef}
        role="tablist"
        aria-label={rest['aria-label']}
        className={`tabs ${className}`.trim()}
        onKeyDown={onKeyDown}
      >
        {items.map((t) => {
          const active = t.value === value
          return (
            <button
              key={t.value}
              id={`${baseId}-tab-${t.value}`}
              data-tabvalue={t.value}
              type="button"
              role="tab"
              aria-selected={active}
              aria-controls={`${baseId}-panel-${t.value}`}
              tabIndex={active ? 0 : -1}
              className={active ? 'tab tab--active' : 'tab'}
              onClick={() => onChange(t.value)}
            >
              {t.label}
              {typeof t.count === 'number' && <span className="tab__count">{t.count}</span>}
            </button>
          )
        })}
      </div>
      {children}
    </TabsCtx.Provider>
  )
}

interface TabPanelProps {
  value: string
  children: ReactNode
  className?: string
}

/** Panel for one tab; renders only while its tab is active. */
export function TabPanel({ value, children, className }: TabPanelProps) {
  const ctx = useContext(TabsCtx)
  if (!ctx) throw new Error('TabPanel must be used inside <Tabs>')
  if (ctx.value !== value) return null
  return (
    <div
      id={`${ctx.baseId}-panel-${value}`}
      role="tabpanel"
      aria-labelledby={`${ctx.baseId}-tab-${value}`}
      tabIndex={0}
      className={className}
    >
      {children}
    </div>
  )
}
