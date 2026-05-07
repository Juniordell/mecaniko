'use client'

import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from 'react'

type Variant = 'primary' | 'accent' | 'ghost' | 'quiet' | 'danger' | 'danger-quiet'
type Size = 'sm' | 'md' | 'lg'

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant
  size?: Size
  block?: boolean
  loading?: boolean
  /** Optional keyboard shortcut hint (e.g. "N" → renders as `[N]`). */
  kbd?: string
  /** Icon rendered before children. */
  iconLeft?: ReactNode
  /** Icon rendered after children. */
  iconRight?: ReactNode
}

/**
 * Canonical button. Always use this instead of hand-rolling
 * `<button className="bg-ink-12 text-white h-control...">`.
 *
 * Maps to the `.btn` family in globals.css, so visual changes happen in
 * one place. Variants mirror the audit guidance:
 * - primary: dark ink CTA (default save/submit)
 * - accent: gold (rare, "active state" semantics)
 * - ghost: bordered surface, neutral CTA
 * - quiet: text-only, secondary action
 * - danger: solid red CTA (destructive primary, e.g. "Apagar")
 * - danger-quiet: text-only red on hover (destructive secondary)
 */
export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  {
    variant = 'primary',
    size = 'md',
    block,
    loading,
    kbd,
    iconLeft,
    iconRight,
    className = '',
    children,
    disabled,
    ...rest
  },
  ref,
) {
  const cls = [
    'btn',
    `btn--${variant}`,
    size === 'sm' && 'btn--sm',
    size === 'lg' && 'btn--lg',
    block && 'btn--block',
    className,
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <button ref={ref} className={cls} disabled={disabled || loading} {...rest}>
      {iconLeft}
      {children}
      {iconRight}
      {kbd && <span className="btn__kbd">{kbd}</span>}
    </button>
  )
})
