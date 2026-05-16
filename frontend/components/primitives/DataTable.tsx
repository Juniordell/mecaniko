'use client'

import type { ReactNode } from 'react'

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
  /** Mobile (<768px) card for one row. Falls back to stacked label/value. */
  renderCard?: (row: Row) => ReactNode
  /** Shown (replacing the whole table) when `rows` is empty. */
  empty?: ReactNode
  onRowClick?: (row: Row) => void
  className?: string
}

/**
 * Phase 1 primitive (design rewrite 2026-05-16). Desktop: a `.list`
 * grid with a `.list__row--head` header. Mobile: a card per row. Both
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
  renderCard,
  empty,
  onRowClick,
  className = '',
}: DataTableProps<Row>) {
  if (rows.length === 0 && empty) return <>{empty}</>

  const template = columns.map((c) => c.width ?? '1fr').join(' ')
  const alignCls = (a?: Column<Row>['align']) =>
    a === 'right' ? 'text-right' : a === 'center' ? 'text-center' : ''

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
        {rows.map((row) => (
          <div
            key={getRowKey(row)}
            role="row"
            className="list__row"
            style={{
              gridTemplateColumns: template,
              cursor: onRowClick ? 'pointer' : undefined,
            }}
            onClick={onRowClick ? () => onRowClick(row) : undefined}
          >
            {columns.map((c) => (
              <div key={c.key} role="cell" className={alignCls(c.align)}>
                {c.render(row)}
              </div>
            ))}
          </div>
        ))}
      </div>

      {/* Mobile cards */}
      <div className="md:hidden flex flex-col gap-2">
        {rows.map((row) => (
          <div
            key={getRowKey(row)}
            className="card card__body"
            onClick={onRowClick ? () => onRowClick(row) : undefined}
            style={{ cursor: onRowClick ? 'pointer' : undefined }}
          >
            {renderCard ? (
              renderCard(row)
            ) : (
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
            )}
          </div>
        ))}
      </div>
    </>
  )
}
