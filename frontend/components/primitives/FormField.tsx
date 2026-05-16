'use client'

import {
  Children,
  cloneElement,
  isValidElement,
  useId,
  type ReactElement,
  type ReactNode,
} from 'react'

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
 * Phase 1 hardening (2026-05-16): when `children` is a single element,
 * the label is programmatically associated with it (`htmlFor`/`id`) and
 * hint/error are wired via `aria-describedby` + `aria-invalid`. Pass an
 * explicit `id` on the control to override the generated one.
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
  const autoId = useId()
  const hintId = `${autoId}-hint`
  const errorId = `${autoId}-error`

  // toArray (not Children.only — that throws on a lone string child).
  const kids = Children.toArray(children)
  const only = kids.length === 1 ? kids[0] : null
  let control: ReactNode = children
  let labelFor: string | undefined

  if (only && isValidElement(only)) {
    const el = only as ReactElement<Record<string, unknown>>
    const controlId = (el.props.id as string) ?? autoId
    labelFor = controlId
    const describedBy =
      [
        error ? errorId : null,
        hint && !error ? hintId : null,
        el.props['aria-describedby'] as string | undefined,
      ]
        .filter(Boolean)
        .join(' ') || undefined
    control = cloneElement(el, {
      id: controlId,
      'aria-describedby': describedBy,
      'aria-invalid': error ? true : el.props['aria-invalid'],
    })
  }

  return (
    <div className={inline ? 'field field--inline' : 'field'}>
      <label className="field__label" htmlFor={labelFor}>
        {label}
        {optional && <span className="field__optional"> · opcional</span>}
      </label>
      {control}
      {hint && !error && (
        <div className="field__hint" id={hintId}>
          {hint}
        </div>
      )}
      {error && (
        <div className="field__error" id={errorId} role="alert" aria-live="polite">
          {error}
        </div>
      )}
    </div>
  )
}
