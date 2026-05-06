'use client'

import type { OrdemServico } from '@/lib/types'
import { Avatar, Icon, fmtBRshort } from '@/components/primitives/Design'

const formatPlaca = (placa: string | null) => {
  if (!placa) return ''
  const clean = placa.replace(/[-\s]/g, '')
  if (clean.length === 7) return `${clean.slice(0, 3)}-${clean.slice(3)}`
  return clean
}

const timeSince = (date: string) => {
  const diff = Date.now() - new Date(date).getTime()
  const mins = Math.floor(diff / 60000)
  if (mins < 60) return `${mins}min`
  const hours = Math.floor(mins / 60)
  if (hours < 24) return `${hours}h`
  return `${Math.floor(hours / 24)}d`
}

interface Props {
  os: OrdemServico
  onOpen?: (os: OrdemServico) => void
  isActive?: boolean
}

export function OSKanbanCard({ os, onOpen, isActive }: Props) {
  const vehicleParts = [
    [os.veiculo_marca, os.veiculo_modelo].filter(Boolean).join(' '),
    os.veiculo_ano ? String(os.veiculo_ano) : null,
  ].filter(Boolean)
  const vehicleLabel = vehicleParts.join(' · ')

  const photoCount = os.fotos?.length ?? 0
  const showProgress = os.status === 'em_andamento'
  const progressPct = 60

  // Priority heuristic: aguardando_aprovacao=hi, em_andamento=md, else=lo
  const priority =
    os.status === 'aguardando_aprovacao'
      ? 'hi'
      : os.status === 'em_andamento'
      ? 'md'
      : 'lo'

  let alert: { text: string; tone: 'amber' | 'red' } | null = null
  if (os.status === 'rascunho') alert = { text: 'Aguardando aprovação', tone: 'amber' }
  else if (os.status === 'aguardando_aprovacao')
    alert = { text: 'Aguardando aprovação', tone: 'amber' }

  // Map tipo_servico to a tag color
  const tagColor: Record<string, string> = {
    motor: 'orange',
    freios: 'red',
    suspensao: 'violet',
    eletrica: 'amber',
    revisao: 'blue',
    manutencao_preventiva: 'green',
    manutencao_corretiva: 'orange',
  }
  const serviceTag = os.tipo_servico ? tagColor[os.tipo_servico] ?? 'mute' : null

  return (
    <div
      className={'wf-card' + (isActive ? ' is-active' : '')}
      onClick={() => onOpen?.(os)}
    >
      <div className={'wf-card__priority wf-card__priority--' + priority} />
      <div className="wf-card__head">
        <span className="wf-card__id">{os.numero}</span>
        <div style={{ display: 'flex', gap: 2 }}>
          <button
            type="button"
            onClick={(e) => e.stopPropagation()}
            style={{
              width: 22,
              height: 22,
              border: 0,
              background: 'transparent',
              borderRadius: 4,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: 'var(--ink-7)',
              cursor: 'pointer',
            }}
            title="Ações"
          >
            {Icon.more(13)}
          </button>
        </div>
      </div>
      <div className="wf-card__title">
        {os.descricao_estruturada || 'Sem descrição'}
      </div>
      {(os.veiculo_placa || vehicleLabel) && (
        <div className="wf-card__vehicle">
          {os.veiculo_placa && (
            <span className="wf-card__plate">{formatPlaca(os.veiculo_placa)}</span>
          )}
          <span className="wf-card__veh-text">{vehicleLabel}</span>
        </div>
      )}

      {serviceTag && os.tipo_servico && (
        <div className="wf-card__tags">
          <span className={'tag tag--' + serviceTag}>
            {os.tipo_servico.replace(/_/g, ' ')}
          </span>
        </div>
      )}

      {showProgress && (
        <div className="wf-card__progress-row">
          <div className="wf-card__progress-meta">
            <span>Em execução</span>
            <span className="num">{progressPct}%</span>
          </div>
          <div className="wf-card__progress">
            <div className="wf-card__progress-fill" style={{ width: progressPct + '%' }} />
          </div>
        </div>
      )}

      {alert && (
        <div className={'wf-card__alert' + (alert.tone === 'red' ? ' wf-card__alert--red' : '')}>
          {Icon.flag(11)}
          <span>{alert.text}</span>
        </div>
      )}

      <div className="wf-card__foot">
        <div className="wf-card__foot-left">
          {os.cliente_nome && (
            <div className="avatar-stack">
              <Avatar name={os.cliente_nome} size="xs" />
            </div>
          )}
          <span className="wf-card__foot-item">
            {Icon.clock(11)}
            <span className="num">{timeSince(os.criado_em)}</span>
          </span>
          {photoCount > 0 && (
            <span className="wf-card__foot-item">
              {Icon.clip(11)}
              <span className="num">{photoCount}</span>
            </span>
          )}
        </div>
        <div className="wf-card__value">{fmtBRshort(Number(os.total))}</div>
      </div>
    </div>
  )
}
