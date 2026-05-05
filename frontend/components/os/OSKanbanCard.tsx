'use client'

import type { OrdemServico } from '@/lib/types'

const fmtBRL = (v: number) =>
  new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(v)

const formatPlaca = (placa: string | null) => {
  if (!placa) return ''
  const clean = placa.replace(/[-\s]/g, '')
  if (clean.length === 7) return `${clean.slice(0, 3)}-${clean.slice(3)}`
  return clean
}

const timeSince = (date: string) => {
  const diff = Date.now() - new Date(date).getTime()
  const mins = Math.floor(diff / 60000)
  if (mins < 60) return `${mins} min`
  const hours = Math.floor(mins / 60)
  if (hours < 24) return `${hours}h`
  const days = Math.floor(hours / 24)
  return `${days}d`
}

const GRADIENTS = [
  'linear-gradient(135deg, #6B7280 0%, #4B5563 100%)',
  'linear-gradient(135deg, #1E40AF 0%, #1E3A8A 100%)',
  'linear-gradient(135deg, #15803D 0%, #14532D 100%)',
  'linear-gradient(135deg, #B91C1C 0%, #7F1D1D 100%)',
  'linear-gradient(135deg, #6D28D9 0%, #4C1D95 100%)',
  'linear-gradient(135deg, #475569 0%, #1E293B 100%)',
  'linear-gradient(135deg, #C2410C 0%, #7C2D12 100%)',
]

const gradientForOS = (numero: string) => {
  const hash = numero.split('').reduce((s, c) => s + c.charCodeAt(0), 0)
  return GRADIENTS[hash % GRADIENTS.length]
}

function CarSilhouette() {
  return (
    <svg viewBox="0 0 220 100" className="w-3/4 max-w-[180px] text-white/35" fill="none" aria-hidden>
      <g stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M22 70 Q26 56 42 52 L70 36 Q76 32 86 32 L138 32 Q146 32 152 36 L178 52 Q194 56 198 70 L198 74 Q198 78 192 78 L28 78 Q22 78 22 74 Z" />
        <path d="M70 36 L82 24 L138 24 L152 36" />
        <line x1="110" y1="24" x2="110" y2="36" />
        <circle cx="62" cy="78" r="11" fill="currentColor" fillOpacity="0.15" />
        <circle cx="62" cy="78" r="11" />
        <circle cx="62" cy="78" r="4" fill="currentColor" />
        <circle cx="158" cy="78" r="11" fill="currentColor" fillOpacity="0.15" />
        <circle cx="158" cy="78" r="11" />
        <circle cx="158" cy="78" r="4" fill="currentColor" />
      </g>
    </svg>
  )
}

interface Props {
  os: OrdemServico
}

export function OSKanbanCard({ os }: Props) {
  const initials = os.cliente_nome
    ? os.cliente_nome.split(' ').map((p) => p[0]).slice(0, 2).join('').toUpperCase()
    : '—'

  const vehicleParts = [
    [os.veiculo_marca, os.veiculo_modelo].filter(Boolean).join(' '),
    os.veiculo_ano ? String(os.veiculo_ano) : null,
  ].filter(Boolean)
  const vehicleLabel = vehicleParts.join(' · ')

  const hasPhoto = os.fotos && os.fotos.length > 0
  const photoCount = os.fotos?.length ?? 0

  const showProgress = os.status === 'em_andamento'
  const progressPct = 60

  let alert: { text: string; tone: 'amber' | 'blue' } | null = null
  if (os.status === 'rascunho') alert = { text: 'Aguardando aprovação', tone: 'amber' }
  else if (os.status === 'aguardando_aprovacao') alert = { text: 'Aguardando aprovação', tone: 'amber' }

  const showFooterMeta = os.status !== 'rascunho'

  return (
    <div className="bg-surface border border-line rounded-xl overflow-hidden hover:border-gunmetal/30 hover:shadow-sm transition-all">
      {/* Image header */}
      <div
        className="relative h-[110px] flex items-center justify-center overflow-hidden"
        style={
          hasPhoto
            ? {
                backgroundImage: `url(${os.fotos[0]})`,
                backgroundSize: 'cover',
                backgroundPosition: 'center',
              }
            : { background: gradientForOS(os.numero) }
        }
      >
        {!hasPhoto && <CarSilhouette />}

        {/* OS number — top right */}
        <span className="absolute top-2.5 right-2.5 bg-white/95 px-2 py-0.5 rounded font-mono text-[11px] font-bold text-gunmetal tracking-wide">
          {os.numero}
        </span>

        {/* Plate — bottom left */}
        {os.veiculo_placa && (
          <span className="absolute bottom-2.5 left-2.5 bg-gunmetal text-white px-2 py-0.5 rounded font-mono text-[11px] font-bold tracking-wider">
            {formatPlaca(os.veiculo_placa)}
          </span>
        )}
      </div>

      {/* Body */}
      <div className="p-3.5 space-y-2">
        {/* Client */}
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 rounded-full bg-gunmetal text-white flex items-center justify-center text-[9px] font-bold shrink-0">
            {initials}
          </div>
          <span className="text-[14px] font-semibold text-gunmetal truncate">
            {os.cliente_nome ?? 'Cliente desconhecido'}
          </span>
        </div>

        {/* Vehicle */}
        {vehicleLabel && (
          <p className="text-[12px] text-mute truncate -mt-0.5">{vehicleLabel}</p>
        )}

        {/* Description */}
        {os.descricao_estruturada && (
          <p className="text-[13px] text-body leading-relaxed line-clamp-2">
            {os.descricao_estruturada}
          </p>
        )}

        {/* Alert */}
        {alert && (
          <div
            className={`flex items-center gap-1.5 text-[11px] font-medium px-2 py-1.5 rounded ${
              alert.tone === 'amber'
                ? 'text-amber-700 bg-amber-soft'
                : 'text-blue bg-blue-soft'
            }`}
          >
            <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
              <path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
              <line x1="12" y1="9" x2="12" y2="13" strokeLinecap="round" />
              <circle cx="12" cy="17" r="0.5" fill="currentColor" />
            </svg>
            {alert.text}
          </div>
        )}

        {/* Progress (em_andamento) */}
        {showProgress && (
          <div className="space-y-1.5 pt-0.5">
            <div className="flex justify-between items-center text-[11px]">
              <span className="text-mute">Em execução</span>
              <span className="font-mono font-bold text-gunmetal">{progressPct}%</span>
            </div>
            <div className="h-[3px] bg-line rounded-full overflow-hidden">
              <div
                className="h-full rounded-full transition-all"
                style={{ width: `${progressPct}%`, background: '#2A6FB7' }}
              />
            </div>
          </div>
        )}

        {/* Footer */}
        <div className="flex items-center justify-between pt-2 mt-1 border-t border-line-soft">
          {showFooterMeta ? (
            <div className="flex items-center gap-3 text-[11px] text-mute">
              <span className="flex items-center gap-1">
                <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <circle cx="12" cy="12" r="9" />
                  <polyline points="12 7 12 12 15 14" strokeLinecap="round" />
                </svg>
                {timeSince(os.criado_em)}
              </span>
              {photoCount > 0 && (
                <span className="flex items-center gap-1">
                  <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M21 15V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-4" />
                    <circle cx="9" cy="9" r="2" />
                    <path d="m21 15-5-5L5 21" />
                  </svg>
                  {photoCount}
                </span>
              )}
            </div>
          ) : (
            <span />
          )}
          <span className="font-mono text-[14px] font-bold text-gunmetal">
            {fmtBRL(Number(os.total))}
          </span>
        </div>
      </div>
    </div>
  )
}
