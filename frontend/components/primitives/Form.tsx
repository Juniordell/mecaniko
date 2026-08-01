'use client'

import {
  forwardRef,
  useId,
  useState,
  type FormHTMLAttributes,
  type InputHTMLAttributes,
  type ReactNode,
} from 'react'
import { Button } from './Button'
import type { Tone } from './tone'
import { MecanikoLockup } from '@/components/landing/Brand'

/* ---------------------------------------------------------------------------
 * FieldGrid — responsive form grid (pairs with FormField children)
 * ------------------------------------------------------------------------- */
interface FieldGridProps {
  /** Columns on desktop (≥768px). Always 1 column on mobile. */
  cols?: 1 | 2 | 3
  children: ReactNode
  className?: string
}

const GRID_COLS: Record<1 | 2 | 3, string> = {
  1: 'md:grid-cols-1',
  2: 'md:grid-cols-2',
  3: 'md:grid-cols-3',
}

/** Replaces ad-hoc `grid grid-cols-1 md:grid-cols-2 gap-4` form blocks. */
export function FieldGrid({ cols = 2, children, className = '' }: FieldGridProps) {
  return (
    <div className={`grid grid-cols-1 ${GRID_COLS[cols]} gap-x-4 ${className}`.trim()}>
      {children}
    </div>
  )
}

/* ---------------------------------------------------------------------------
 * SettingsSection / SettingsCard — Configuracoes building blocks
 * ------------------------------------------------------------------------- */
interface SettingsSectionProps {
  title: ReactNode
  description?: ReactNode
  action?: ReactNode
  children: ReactNode
  className?: string
}

export function SettingsSection({
  title,
  description,
  action,
  children,
  className = '',
}: SettingsSectionProps) {
  return (
    <section className={`mb-7 ${className}`.trim()}>
      <div className="flex items-start justify-between gap-3 mb-3">
        <div className="min-w-0">
          <h2 className="text-section font-semibold text-ink-12">{title}</h2>
          {description && (
            <p className="text-caption text-ink-7 mt-0.5">{description}</p>
          )}
        </div>
        {action && <div className="shrink-0">{action}</div>}
      </div>
      {children}
    </section>
  )
}

interface SettingsCardProps {
  title?: ReactNode
  subtitle?: ReactNode
  action?: ReactNode
  children: ReactNode
  className?: string
}

/** `.card` with an optional `.card__head`. */
export function SettingsCard({
  title,
  subtitle,
  action,
  children,
  className = '',
}: SettingsCardProps) {
  return (
    <div className={`card ${className}`.trim()}>
      {(title || action) && (
        <div className="card__head">
          <div className="min-w-0">
            {title && <div className="card__title">{title}</div>}
            {subtitle && <div className="card__sub">{subtitle}</div>}
          </div>
          {action && <div className="shrink-0">{action}</div>}
        </div>
      )}
      <div className="card__body">{children}</div>
    </div>
  )
}

/* ---------------------------------------------------------------------------
 * FormAlert — the missing role="alert" banner
 * ------------------------------------------------------------------------- */
type AlertTone = Extract<Tone, 'danger' | 'info' | 'success'>

const ALERT_TAG: Record<AlertTone, string> = {
  danger: 'tag--red',
  info: 'tag--blue',
  success: 'tag--green',
}

interface FormAlertProps {
  tone?: AlertTone
  children: ReactNode
  className?: string
}

/**
 * Inline form feedback that is actually announced. Replaces the bare
 * `<p className="field__error">` / `text-xs text-red` the audit flagged
 * on /login and /cadastro (no role, not announced).
 */
export function FormAlert({
  tone = 'danger',
  children,
  className = '',
}: FormAlertProps) {
  return (
    <div
      role="alert"
      aria-live="assertive"
      className={`tag ${ALERT_TAG[tone]} block w-full px-3 py-2 text-caption ${className}`.trim()}
    >
      {children}
    </div>
  )
}

/* ---------------------------------------------------------------------------
 * PasswordInput — input + accessible reveal toggle
 * ------------------------------------------------------------------------- */
type PasswordInputProps = Omit<InputHTMLAttributes<HTMLInputElement>, 'type'>

/** `.input` with a show/hide button (the audit asked for password reveal). */
export const PasswordInput = forwardRef<HTMLInputElement, PasswordInputProps>(
  function PasswordInput({ className = '', ...rest }, ref) {
    const [show, setShow] = useState(false)
    return (
      <div className="relative">
        <input
          ref={ref}
          type={show ? 'text' : 'password'}
          className={`input pr-10 ${className}`.trim()}
          {...rest}
        />
        <button
          type="button"
          onClick={() => setShow((s) => !s)}
          aria-label={show ? 'Ocultar senha' : 'Mostrar senha'}
          aria-pressed={show}
          className="absolute right-1 top-1/2 -translate-y-1/2 w-control h-control flex items-center justify-center text-ink-7 hover:text-ink-12 rounded-mk-md"
        >
          {show ? (
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 10 8 10 8a13.16 13.16 0 0 1-1.67 2.68" />
              <path d="M6.61 6.61A13.5 13.5 0 0 0 2 12s3 8 10 8a9.74 9.74 0 0 0 5.39-1.61" />
              <line x1="2" y1="2" x2="22" y2="22" />
            </svg>
          ) : (
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M2 12s3-8 10-8 10 8 10 8-3 8-10 8-10-8-10-8z" />
              <circle cx="12" cy="12" r="3" />
            </svg>
          )}
        </button>
      </div>
    )
  },
)

/* ---------------------------------------------------------------------------
 * AuthForm — login/cadastro/reset shell
 * ------------------------------------------------------------------------- */
interface AuthFormProps extends Omit<FormHTMLAttributes<HTMLFormElement>, 'title'> {
  title: ReactNode
  subtitle?: ReactNode
  /** Error string → rendered as an announced FormAlert above the submit. */
  error?: ReactNode
  submitLabel: string
  loadingLabel?: string
  loading?: boolean
  /** Disable submit independent of `loading` (e.g. empty required field). */
  submitDisabled?: boolean
  children: ReactNode
  /** Links below the card (e.g. "Esqueci minha senha"). */
  footer?: ReactNode
}

/**
 * Standard auth card body (used inside `.auth__form-wrap > .auth__card`).
 * Keeps the existing visual structure but centralizes the announced
 * error + submit/loading state the audit found inconsistent.
 */
export function AuthForm({
  title,
  subtitle,
  error,
  submitLabel,
  loadingLabel,
  loading,
  submitDisabled,
  children,
  footer,
  ...formProps
}: AuthFormProps) {
  const headingId = useId()
  return (
    <div className="auth__card">
      {/* Mobile brand — the split-screen AuthPanel is hidden < md, so
          without this a phone signup would see no branding at all. */}
      <div className="md:hidden mb-6">
        <MecanikoLockup iconSize={26} wordSize={19} />
        <p className="text-caption text-ink-7 mt-2">Gestão para oficinas mecânicas</p>
      </div>
      <h1 className="auth__title" id={headingId}>
        {title}
      </h1>
      {subtitle && <p className="auth__sub">{subtitle}</p>}
      <form className="space-y-3.5" aria-labelledby={headingId} {...formProps}>
        {children}
        {error && <FormAlert tone="danger">{error}</FormAlert>}
        <Button
          type="submit"
          variant="primary"
          size="lg"
          block
          loading={loading}
          disabled={submitDisabled}
          className="mt-2"
        >
          {loading ? (loadingLabel ?? `${submitLabel}…`) : submitLabel}
        </Button>
      </form>
      {footer && <div className="mt-6 text-center">{footer}</div>}
    </div>
  )
}
