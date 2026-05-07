'use client'

import type { ReactNode } from 'react'

interface FormFieldProps {
  label: ReactNode
  hint?: ReactNode
  error?: ReactNode
  optional?: boolean
  children: ReactNode
  /** Set true to render label/control side-by-side (rare). */
  inline?: boolean
}

/**
 * Canonical form field wrapper. Renders label + control + optional
 * hint / error message. Always use this for new forms instead of
 * hand-rolling `<div className="flex flex-col gap-1.5"><label>…`.
 *
 * Pair with the `.input`, `.select`, `.textarea` classes in globals.css.
 */
export function FormField({
  label,
  hint,
  error,
  optional,
  children,
  inline,
}: FormFieldProps) {
  return (
    <div className={inline ? 'field field--inline' : 'field'}>
      <label className="field__label">
        {label}
        {optional && (
          <span className="field__optional"> · opcional</span>
        )}
      </label>
      {children}
      {hint && !error && <div className="field__hint">{hint}</div>}
      {error && (
        <div className="field__error" role="alert" aria-live="polite">
          {error}
        </div>
      )}
    </div>
  )
}
