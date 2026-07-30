'use client'

import Link from 'next/link'
import { useEffect, useState, type KeyboardEvent, type ReactNode } from 'react'
import { Button } from './Button'
import { Callout } from './Callout'
import { Icon } from './Icon'

export interface Column<Row> {
  /** Stable id, also used as React key for the cell. */
  key: string
  header: ReactNode
  /** CSS grid track for this column (e.g. "1fr", "120px", "minmax(0,2fr)"). */
  width?: string
  align?: 'left' | 'right' | 'center'
  /** Renders a sort button in the header (needs onSort on the table). */
  sortable?: boolean
  render: (row: Row) => ReactNode
}

export type SortDir = 'asc' | 'desc'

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
  /** v2: shimmer rows while the fetch is in flight. */
  loading?: boolean
  /** v2: error state (replaces the table). Pair with onRetry. */
  error?: ReactNode
  onRetry?: () => void
  /** v2: controlled sorting — columns opt in with `sortable`. */
  sortKey?: string
  sortDir?: SortDir
  onSort?: (key: string, dir: SortDir) => void
  /** v2: client-side pagination; footer hidden when rows fit one page. */
  pageSize?: number
  className?: string
}

const SKELETON_ROWS = 4

/**
 * Phase 1 primitive (design rewrite 2026-05-16; v2 2026-07-30 adds
 * loading/error/sort/pagination). Desktop: a `.list` grid with a
 * `.list__row--head` header. Mobile: one card per row. Both derive from
 * the same `columns` so headers/cells never drift.
 */
export function DataTable<Row>({
  columns,
  rows,
  getRowKey,
  getRowHref,
  onRowClick,
  renderCard,
  empty,
  loading,
  error,
  onRetry,
  sortKey,
  sortDir,
  onSort,
  pageSize,
  className = '',
}: DataTableProps<Row>) {
  const [page, setPage] = useState(0)
  const total = rows.length
  useEffect(() => {
    setPage(0)
  }, [total])

  if (error) {
    return (
      <Callout tone="danger" live className={className}>
        <div className="flex flex-col items-start gap-2">
          <div>{error}</div>
          {onRetry && (
            <Button variant="ghost" size="sm" onClick={onRetry}>
              Tentar novamente
            </Button>
          )}
        </div>
      </Callout>
    )
  }

  if (total === 0 && empty && !loading) return <>{empty}</>

  const paged = pageSize ? rows.slice(page * pageSize, (page + 1) * pageSize) : rows
  const pageStart = pageSize ? page * pageSize : 0
  const pageEnd = pageSize ? Math.min(pageStart + pageSize, total) : total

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

  const headerCell = (c: Column<Row>) => {
    if (!c.sortable || !onSort) return c.header
    const active = sortKey === c.key
    const nextDir: SortDir = active && sortDir === 'asc' ? 'desc' : 'asc'
    return (
      <button
        type="button"
        onClick={() => onSort(c.key, nextDir)}
        className="inline-flex items-center gap-1 bg-transparent border-0 p-0 cursor-pointer"
        /* header row typography comes from .list__row--head */
        style={{ font: 'inherit', color: 'inherit', textTransform: 'inherit', letterSpacing: 'inherit' }}
      >
        {c.header}
        {active && <Icon name={sortDir === 'asc' ? 'chevron-up' : 'chevron-down'} size={12} />}
      </button>
    )
  }

  const skeletonRow = (i: number) => (
    <div key={`skel-${i}`} role="row" className="list__row" style={{ gridTemplateColumns: template }}>
      {columns.map((c) => (
        <div key={c.key} role="cell">
          <span className="mk-skel" />
        </div>
      ))}
    </div>
  )

  return (
    <>
      {/* Desktop table */}
      <div className={`list hidden md:block ${className}`.trim()} role="table" aria-busy={loading || undefined}>
        <div
          className="list__row list__row--head"
          role="row"
          style={{ gridTemplateColumns: template }}
        >
          {columns.map((c) => (
            <div
              key={c.key}
              role="columnheader"
              aria-sort={
                sortKey === c.key ? (sortDir === 'asc' ? 'ascending' : 'descending') : undefined
              }
              className={alignCls(c.align)}
            >
              {headerCell(c)}
            </div>
          ))}
        </div>
        {loading
          ? Array.from({ length: SKELETON_ROWS }, (_, i) => skeletonRow(i))
          : paged.map((row) => {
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
      <div className="md:hidden flex flex-col gap-2" aria-busy={loading || undefined}>
        {loading
          ? Array.from({ length: 3 }, (_, i) => (
              <div key={`skel-card-${i}`} className="card card__body">
                <span className="mk-skel" />
              </div>
            ))
          : paged.map((row) => {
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

      {/* Pagination footer (both breakpoints) */}
      {!loading && pageSize && total > pageSize ? (
        <div className="flex items-center justify-between gap-3 mt-3">
          <span className="text-caption text-ink-7 num">
            Mostrando {pageStart + 1}–{pageEnd} de {total}
          </span>
          <div className="flex gap-2">
            <Button
              variant="ghost"
              size="sm"
              disabled={page === 0}
              onClick={() => setPage((p) => p - 1)}
            >
              Anterior
            </Button>
            <Button
              variant="ghost"
              size="sm"
              disabled={pageEnd >= total}
              onClick={() => setPage((p) => p + 1)}
            >
              Próxima
            </Button>
          </div>
        </div>
      ) : null}
    </>
  )
}
