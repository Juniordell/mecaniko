'use client'

/* Primitives derived from the Claude Design handoff (Pipedrive/Attio aesthetic) */

import type { OSStatus } from '@/lib/types'

export const initials = (name: string | null | undefined): string => {
  if (!name) return '—'
  return name
    .split(' ')
    .filter(Boolean)
    .map((p) => p[0])
    .slice(0, 2)
    .join('')
    .toUpperCase()
}

export const tintFor = (name: string | null | undefined): string => {
  if (!name) return 't-1'
  const code = name.length + name.charCodeAt(0)
  return 't-' + ((code % 7) + 1)
}

export const fmtBR = (n: number | string | null | undefined): string => {
  if (n === null || n === undefined || n === '') return '—'
  const raw = typeof n === 'string' ? Number(n) : n
  if (!Number.isFinite(raw)) return '—'
  return (
    'R$ ' +
    raw.toLocaleString('pt-BR', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })
  )
}

export const fmtBRshort = (n: number | string | null | undefined): string => {
  if (n === null || n === undefined || n === '') return '—'
  const raw = typeof n === 'string' ? Number(n) : n
  if (!Number.isFinite(raw)) return '—'
  return 'R$ ' + raw.toLocaleString('pt-BR')
}

/** Parse pt-BR money text ("1.234,56") into a number (1234.56). */
export const parseBRMoney = (value: string): number => {
  const normalized = value.replace(/\./g, '').replace(',', '.')
  return Number(normalized)
}

type DateInput = string | number | Date | null | undefined
type DateMode = 'short' | 'medium' | 'long' | 'monthYear' | 'time' | 'datetime' | 'relative'

const _toDate = (raw: DateInput): Date | null => {
  if (raw === null || raw === undefined || raw === '') return null
  const d = raw instanceof Date ? raw : new Date(raw)
  return Number.isNaN(d.getTime()) ? null : d
}

/**
 * Canonical Brazilian date formatter. Modes:
 *   short    → 04/05            (no year)
 *   medium   → 04 mai 2026
 *   long     → segunda, 04 de maio de 2026
 *   monthYear→ maio 2026
 *   time     → 14:30
 *   datetime → 04/05 14:30
 *   relative → "agora", "há 5 min", "ontem", "há 3 d", or fallback medium
 */
export const fmtDateBR = (raw: DateInput, mode: DateMode = 'short'): string => {
  const d = _toDate(raw)
  if (!d) return '—'
  switch (mode) {
    case 'short':
      return d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })
    case 'medium':
      return d.toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', year: 'numeric' })
    case 'long':
      return d.toLocaleDateString('pt-BR', {
        weekday: 'long',
        day: '2-digit',
        month: 'long',
        year: 'numeric',
      })
    case 'monthYear':
      return d.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' })
    case 'time':
      return d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })
    case 'datetime':
      return (
        d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' }) +
        ' ' +
        d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })
      )
    case 'relative': {
      const diffSec = (Date.now() - d.getTime()) / 1000
      if (diffSec < 0) return d.toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' })
      if (diffSec < 60) return 'agora'
      if (diffSec < 3600) return `há ${Math.floor(diffSec / 60)} min`
      if (diffSec < 86400) return `há ${Math.floor(diffSec / 3600)} h`
      if (diffSec < 172800) return 'ontem'
      if (diffSec < 604800) return `há ${Math.floor(diffSec / 86400)} d`
      return d.toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' })
    }
  }
}

/**
 * Format a Brazilian phone number for display.
 * Accepts E.164 (+5511999999999), DDI-less (11999999999), or already-formatted.
 * Returns "(11) 99999-9999" for mobile, "(11) 9999-9999" for landline,
 * or the input unchanged when the shape doesn't match. Empty/null → "—".
 */
export const fmtPhone = (raw: string | null | undefined): string => {
  if (!raw) return '—'
  const digits = raw.replace(/\D/g, '')
  // Strip Brazilian country code +55 if present
  const local = digits.startsWith('55') && digits.length >= 12
    ? digits.slice(2)
    : digits
  if (local.length === 11) {
    return `(${local.slice(0, 2)}) ${local.slice(2, 7)}-${local.slice(7)}`
  }
  if (local.length === 10) {
    return `(${local.slice(0, 2)}) ${local.slice(2, 6)}-${local.slice(6)}`
  }
  return raw
}

interface AvatarProps {
  name: string | null | undefined
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl' | 'default'
  className?: string
}

export const Avatar = ({ name, size = 'default', className = '' }: AvatarProps) => {
  const sizeCls = size === 'default' ? '' : `avatar--${size}`
  return (
    <div className={`avatar ${tintFor(name)} ${sizeCls} ${className}`.trim()}>
      {initials(name)}
    </div>
  )
}

const STATUS_BADGE_MAP: Record<OSStatus | string, [string, string]> = {
  rascunho: ['badge--draft', 'Rascunho'],
  aprovada: ['badge--prog', 'Aprovada'],
  aguardando_aprovacao: ['badge--wait', 'Aguardando aprovação'],
  em_andamento: ['badge--prog', 'Em andamento'],
  concluida: ['badge--done', 'Concluída'],
  pago: ['badge--done', 'Pago'],
  cancelada: ['badge--late', 'Cancelada'],
}

export const StatusBadge = ({ status }: { status: OSStatus | string }) => {
  const [cls, label] = STATUS_BADGE_MAP[status] ?? STATUS_BADGE_MAP.rascunho
  return <span className={`badge ${cls}`}>{label}</span>
}

/** Canonical pt-BR label for an OS status (single source of truth). */
export const osStatusLabel = (status: OSStatus | string): string =>
  (STATUS_BADGE_MAP[status] ?? STATUS_BADGE_MAP.rascunho)[1]

interface SparklineProps {
  values: number[]
  width?: number
  height?: number
  color?: string
}

export const Sparkline = ({
  values,
  width = 72,
  height = 28,
  color = 'currentColor',
}: SparklineProps) => {
  if (values.length === 0) return null
  const max = Math.max(...values)
  const min = Math.min(...values)
  const range = max - min || 1
  const pts = values.map((v, i) => {
    const x = (i / Math.max(values.length - 1, 1)) * width
    const y = height - ((v - min) / range) * (height - 4) - 2
    return [x, y] as const
  })
  const d = pts.map(([x, y], i) => (i === 0 ? `M${x},${y}` : `L${x},${y}`)).join(' ')
  const area = `${d} L${width},${height} L0,${height} Z`
  return (
    <svg width={width} height={height} style={{ display: 'block' }}>
      <path d={area} fill={color} fillOpacity="0.12" />
      <path
        d={d}
        fill="none"
        stroke={color}
        strokeWidth="1.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

/* Inline icons matching the design's Icon set */
export const Icon = {
  plus: (s = 14) => (
    <svg width={s} height={s} viewBox="0 0 14 14" fill="none">
      <line x1="7" y1="2.5" x2="7" y2="11.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
      <line x1="2.5" y1="7" x2="11.5" y2="7" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  ),
  flag: (s = 12) => (
    <svg width={s} height={s} viewBox="0 0 12 12" fill="none">
      <path
        d="M2.5 1.5v9M2.5 2c2-.7 3.5.7 5.5 0v4c-2 .7-3.5-.7-5.5 0V2z"
        stroke="currentColor"
        strokeWidth="1.3"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
    </svg>
  ),
  more: (s = 14) => (
    <svg width={s} height={s} viewBox="0 0 14 14" fill="none">
      <circle cx="3" cy="7" r="1.1" fill="currentColor" />
      <circle cx="7" cy="7" r="1.1" fill="currentColor" />
      <circle cx="11" cy="7" r="1.1" fill="currentColor" />
    </svg>
  ),
  msg: (s = 12) => (
    <svg width={s} height={s} viewBox="0 0 12 12" fill="none">
      <path
        d="M2 3h8v5H6.5L4 10V8H2V3z"
        stroke="currentColor"
        strokeWidth="1.3"
        strokeLinejoin="round"
      />
    </svg>
  ),
  clip: (s = 12) => (
    <svg width={s} height={s} viewBox="0 0 12 12" fill="none">
      <path
        d="M9 5L5.5 8.5c-.8.8-2 .8-2.7 0-.8-.8-.8-2 0-2.7l4-4c.5-.5 1.4-.5 1.9 0s.5 1.4 0 1.9L4.7 7.6c-.3.3-.7.3-1 0s-.3-.7 0-1L7 3.3"
        stroke="currentColor"
        strokeWidth="1.3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  ),
  clock: (s = 12) => (
    <svg width={s} height={s} viewBox="0 0 12 12" fill="none">
      <circle cx="6" cy="6" r="4.5" stroke="currentColor" strokeWidth="1.3" />
      <path d="M6 3.5V6l1.5 1" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
    </svg>
  ),
  x: (s = 12) => (
    <svg width={s} height={s} viewBox="0 0 12 12" fill="none">
      <line x1="3" y1="3" x2="9" y2="9" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      <line x1="9" y1="3" x2="3" y2="9" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  ),
  check: (s = 12) => (
    <svg width={s} height={s} viewBox="0 0 12 12" fill="none">
      <path
        d="M2.5 6.2L5 8.7L9.5 4"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  ),
  whats: (s = 14) => (
    <svg width={s} height={s} viewBox="0 0 14 14" fill="none">
      <path
        d="M7 1.5C3.7 1.5 1 4.2 1 7.5c0 1.2.4 2.3 1 3.3L1 13.5l2.8-1c1 .5 2.1.8 3.2.8 3.3 0 6-2.7 6-6S10.3 1.5 7 1.5z"
        stroke="currentColor"
        strokeWidth="1.3"
        strokeLinejoin="round"
      />
    </svg>
  ),
  board: (s = 14) => (
    <svg width={s} height={s} viewBox="0 0 14 14" fill="none">
      <rect x="1.5" y="2" width="3.4" height="10" rx="1" stroke="currentColor" strokeWidth="1.4" />
      <rect x="5.6" y="2" width="3.4" height="6.5" rx="1" stroke="currentColor" strokeWidth="1.4" />
      <rect x="9.7" y="2" width="3" height="8" rx="1" stroke="currentColor" strokeWidth="1.4" />
    </svg>
  ),
  list: (s = 14) => (
    <svg width={s} height={s} viewBox="0 0 14 14" fill="none">
      <line x1="2" y1="3.5" x2="12" y2="3.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      <line x1="2" y1="7" x2="12" y2="7" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      <line x1="2" y1="10.5" x2="12" y2="10.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  ),
  filter: (s = 14) => (
    <svg width={s} height={s} viewBox="0 0 14 14" fill="none">
      <path
        d="M2 3h10l-3.8 4.5V12L5.8 11V7.5L2 3z"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
    </svg>
  ),
  back: (s = 14) => (
    <svg width={s} height={s} viewBox="0 0 14 14" fill="none">
      <path
        d="M9 3l-4 4 4 4"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  ),
  chev: (s = 12, dir: 'down' | 'up' | 'left' | 'right' = 'down') => {
    const r = { down: 0, up: 180, right: -90, left: 90 }[dir]
    return (
      <svg
        width={s}
        height={s}
        viewBox="0 0 12 12"
        fill="none"
        style={{ transform: `rotate(${r}deg)` }}
      >
        <path
          d="M3 5l3 3 3-3"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    )
  },
  print: (s = 14) => (
    <svg width={s} height={s} viewBox="0 0 14 14" fill="none">
      <rect x="3.5" y="2" width="7" height="3" stroke="currentColor" strokeWidth="1.3" />
      <rect x="2" y="5" width="10" height="5" rx="1" stroke="currentColor" strokeWidth="1.3" />
      <rect x="3.5" y="8" width="7" height="4" stroke="currentColor" strokeWidth="1.3" />
    </svg>
  ),
}
