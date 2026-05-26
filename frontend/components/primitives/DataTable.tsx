'use client'

import Link from 'next/link'
import type { KeyboardEvent, ReactNode } from 'react'

export interface Column<Row> {
  /** Stable id, also used as React key for the cell. */
  key: string
  header: ReactNode
  /** CSS grid track for this column (e.g. "1fr", "120px", "minmax(0,2fr)"). */
  width?: string
  align?: 'left' | 'right' | 'center'
  render: (row: Row) => ReactNode
}

interface DataTableProps<Row> {
  columns: Column<Row>[]
  rows: Row[]
  getRowKey: (row: Row) => string
  /**
   * Row navigation target. When set, every desktop row and mobile card
   * is a Next `<Link>` (right/middle-click, keyboard, prefetch all work)
   * — preferred over onRowClick for navigation.
   */
  getRowHref?: (row: Row) => string
  onRowClick?: (row: Row) => void
  /**
   * Mobile (<768px) card body for one row. The consumer fully owns this
   * markup (no wrapper card is added). Falls back to a stacked
   * label/value `.card` when omitted.
   */
  renderCard?: (row: Row) => ReactNode
  /** Shown (replacing the whole table) when `rows` is empty. */
  empty?: ReactNode
  className?: string
}

/**
 * Phase 1 primitive (design rewrite 2026-05-16). Desktop: a `.list`
 * grid with a `.list__row--head` header. Mobile: one card per row. Both
 * derive from the same `columns` so headers/cells never drift.
 *
 * Replaces the per-screen inline `gridTemplateColumns` lists the audit
 * flagged on /os, /notas, /estoque. Grid templates are an explicitly
 * sanctioned inline-style escape (see primitives/README.md).
 */
export function DataTable<Row>({
  columns,
  rows,
  getRowKey,
  getRowHref,
  onRowClick,
  renderCard,
  empty,
  className = '',
}: DataTableProps<Row>) {
  if (rows.length === 0 && empty) return <>{empty}</>

  const template = columns.map((c) => c.width ?? '1fr').join(' ')
  const alignCls = (a?: Column<Row>['align']) =>
    a === 'right' ? 'text-right' : a === 'center' ? 'text-center' : ''
  const interactive = !!(getRowHref || onRowClick)
  const handleKeyboardActivate = (event: KeyboardEvent, row: Row) => {
    if (!onRowClick) return
    if (event.key !== 'Enter' && event.key !== ' ') return
    event.preventDefault()
    onRowClick(row)
  }

  const cells = (row: Row) =>
    columns.map((c) => (
      <div key={c.key} role="cell" className={alignCls(c.align)}>
        {c.render(row)}
      </div>
    ))

  return (
    <>
      {/* Desktop table */}
      <div className={`list hidden md:block ${className}`.trim()} role="table">
        <div
          className="list__row list__row--head"
          role="row"
          style={{ gridTemplateColumns: template }}
        >
          {columns.map((c) => (
            <div key={c.key} role="columnheader" className={alignCls(c.align)}>
              {c.header}
            </div>
          ))}
        </div>
        {rows.map((row) => {
          const style = {
            gridTemplateColumns: template,
            cursor: interactive ? 'pointer' : undefined,
          }
          if (getRowHref) {
            return (
              <Link
                key={getRowKey(row)}
                href={getRowHref(row)}
                role="row"
                className="list__row"
                style={style}
              >
                {cells(row)}
              </Link>
            )
          }
          return (
            <div
              key={getRowKey(row)}
              role="row"
              className="list__row"
              style={style}
              onClick={onRowClick ? () => onRowClick(row) : undefined}
              onKeyDown={onRowClick ? (event) => handleKeyboardActivate(event, row) : undefined}
              tabIndex={onRowClick ? 0 : undefined}
            >
              {cells(row)}
            </div>
          )
        })}
      </div>

      {/* Mobile cards */}
      <div className="md:hidden flex flex-col gap-2">
        {rows.map((row) => {
          const key = getRowKey(row)
          const inner = renderCard ? (
            renderCard(row)
          ) : (
            <div
              className="card card__body"
              onClick={onRowClick ? () => onRowClick(row) : undefined}
              onKeyDown={onRowClick ? (event) => handleKeyboardActivate(event, row) : undefined}
              tabIndex={onRowClick ? 0 : undefined}
              style={{ cursor: interactive ? 'pointer' : undefined }}
            >
              <dl className="flex flex-col gap-1.5">
                {columns.map((c) => (
                  <div key={c.key} className="flex justify-between gap-3">
                    <dt className="text-caption text-ink-7">{c.header}</dt>
                    <dd className="text-caption text-ink-12 text-right">
                      {c.render(row)}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          )
          return getRowHref ? (
            <Link key={key} href={getRowHref(row)} className="block">
              {inner}
            </Link>
          ) : (
            <div key={key}>{inner}</div>
          )
        })}
      </div>
    </>
  )
}
