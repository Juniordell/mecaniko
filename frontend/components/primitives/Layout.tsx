'use client'

import type { ReactNode } from 'react'

/**
 * Phase 1 layout primitives (design rewrite 2026-05-16). Thin wrappers
 * over the existing globals.css component layer (`.content`,
 * `.page-header`, `.page-title`, `.page-sub`, `.seg`) — adopting them
 * changes structure, not pixels.
 */

interface PageShellProps {
  title: ReactNode
  subtitle?: ReactNode
  /** Header-right slot: primary CTA, view toggles, etc. */
  actions?: ReactNode
  children: ReactNode
  /** Tailwind max-width utility to constrain content (e.g. "max-w-2xl"). */
  maxWidth?: string
  /** Mobile-only sticky bar (e.g. the page's single primary action). */
  stickyAction?: ReactNode
  className?: string
}

/**
 * Standard authenticated-page frame: padded `.content` body + a
 * `.page-header` with title/subtitle and an actions slot. Replaces the
 * ad-hoc `<div className="p-4 md:p-7"><h1 className="text-h1…">` blocks
 * the audit flagged across screens.
 */
export function PageShell({
  title,
  subtitle,
  actions,
  children,
  maxWidth,
  stickyAction,
  className = '',
}: PageShellProps) {
  return (
    <div className={`content ${className}`.trim()}>
      <div className={maxWidth ? `${maxWidth} mx-auto` : ''}>
        <header className="page-header">
          <div className="min-w-0">
            <h1 className="page-title">{title}</h1>
            {subtitle && <p className="page-sub">{subtitle}</p>}
          </div>
          {actions && <div className="flex items-center gap-2 shrink-0">{actions}</div>}
        </header>
        {children}
      </div>
      {stickyAction && (
        <div className="mk-pageshell__sticky md:hidden">{stickyAction}</div>
      )}
    </div>
  )
}

interface ToolbarProps {
  /** Left cluster: search, filters. */
  children: ReactNode
  /** Right cluster: segmented control, sync status, secondary actions. */
  right?: ReactNode
  className?: string
}

/**
 * Responsive control bar that sits above a list/table/board: stacks on
 * mobile, splits left/right on desktop. Consolidates the hand-rolled
 * `flex … justify-between` toolbars on /os, /estoque, /caixa, etc.
 */
export function Toolbar({ children, right, className = '' }: ToolbarProps) {
  return (
    <div
      className={`flex flex-col gap-3 md:flex-row md:items-center md:justify-between mb-4 ${className}`.trim()}
    >
      <div className="flex flex-wrap items-center gap-2 min-w-0">{children}</div>
      {right && <div className="flex items-center gap-2 shrink-0">{right}</div>}
    </div>
  )
}

interface SegmentedOption<T extends string> {
  value: T
  label: ReactNode
  /** Accessible name when `label` is icon-only. */
  ariaLabel?: string
}

interface SegmentedProps<T extends string> {
  options: SegmentedOption<T>[]
  value: T
  onChange: (value: T) => void
  /** Accessible name for the whole control. */
  label: string
}

/**
 * Accessible segmented control over `.seg`. Each segment is a real
 * button with `aria-pressed`; the group is labelled. Replaces the
 * board/list view toggles that were color-only.
 */
export function Segmented<T extends string>({
  options,
  value,
  onChange,
  label,
}: SegmentedProps<T>) {
  return (
    <div className="seg" role="group" aria-label={label}>
      {options.map((opt) => (
        <button
          key={opt.value}
          type="button"
          className={value === opt.value ? 'is-active' : ''}
          aria-pressed={value === opt.value}
          aria-label={opt.ariaLabel}
          onClick={() => onChange(opt.value)}
        >
          {opt.label}
        </button>
      ))}
    </div>
  )
}

interface SearchInputProps {
  value: string
  onChange: (value: string) => void
  placeholder?: string
  /** Required: the accessible name. Visually hidden — placeholder is the
   *  visible affordance, but a label must always exist for a11y. */
  label: string
  className?: string
}

/** Search field with a leading icon and a guaranteed accessible name. */
export function SearchInput({
  value,
  onChange,
  placeholder,
  label,
  className = '',
}: SearchInputProps) {
  return (
    <div className={`relative ${className}`.trim()}>
      <svg
        width="14"
        height="14"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
        className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-7 pointer-events-none"
      >
        <circle cx="11" cy="11" r="7" />
        <path d="m21 21-4.3-4.3" />
      </svg>
      <input
        type="search"
        className="input input--search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label={label}
      />
    </div>
  )
}

/**
 * Sticky action rail for two-column workspaces (OS detail, payment /
 * document flows in Phase 2). Renders nothing structural beyond a
 * sticky column — pages compose the actions inside.
 */
export function ActionPanel({
  children,
  className = '',
}: {
  children: ReactNode
  className?: string
}) {
  return <div className={`mk-action-panel ${className}`.trim()}>{children}</div>
}
