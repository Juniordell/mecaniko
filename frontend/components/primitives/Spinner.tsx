import { HTMLAttributes } from 'react'

type SpinnerSize = 'sm' | 'md' | 'lg'

interface SpinnerProps extends HTMLAttributes<HTMLDivElement> {
  size?: SpinnerSize
  className?: string
  /** Hint when used as a section-level loader (renders below the spinner). */
  label?: string
  /** Render the spinner over a soft background centered in its container. */
  centered?: boolean
}

const SIZES: Record<SpinnerSize, number> = { sm: 14, md: 18, lg: 24 }

export function Spinner({
  size = 'md',
  className = '',
  label,
  centered,
  ...props
}: SpinnerProps) {
  const px = SIZES[size]
  const stroke = size === 'sm' ? 1.6 : size === 'lg' ? 2.2 : 1.8

  const ring = (
    <svg
      width={px}
      height={px}
      viewBox="0 0 24 24"
      fill="none"
      role="status"
      aria-label="Carregando"
      className={`mk-spinner ${className}`.trim()}
      {...props}
    >
      <circle
        cx="12"
        cy="12"
        r="9"
        stroke="currentColor"
        strokeOpacity="0.18"
        strokeWidth={stroke}
      />
      <path
        d="M21 12a9 9 0 0 0-9-9"
        stroke="currentColor"
        strokeWidth={stroke}
        strokeLinecap="round"
      />
    </svg>
  )

  if (!centered && !label) return ring

  return (
    <div
      className="mk-spinner-wrap"
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        padding: centered ? '36px 16px' : 0,
        color: 'var(--ink-7)',
      }}
    >
      {ring}
      {label && (
        <span style={{ fontSize: 12, color: 'var(--ink-7)' }}>{label}</span>
      )}
    </div>
  )
}

/** Subtle three-dot pulse — for inline status next to text. */
export function LoadingDots({ className = '' }: { className?: string }) {
  return (
    <span className={`mk-dots ${className}`.trim()} aria-label="Carregando">
      <span />
      <span />
      <span />
    </span>
  )
}
