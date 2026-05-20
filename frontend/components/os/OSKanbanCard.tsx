'use client'

import type { OrdemServico } from '@/lib/types'
import { Avatar, Icon, fmtBRshort } from '@/components/primitives/Design'
import { WhatsAppStatusIcon } from './WhatsAppStatusIcon'
import {
  formatPlaca,
  timeSince,
  priorityFor,
  tipoServicoColor,
} from '@/lib/os-format'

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

  const priority = priorityFor(os.status)

  let alert: { text: string; tone: 'amber' | 'red' } | null = null
  if (os.status === 'rascunho') alert = { text: 'Aguardando aprovação', tone: 'amber' }
  else if (os.status === 'aguardando_aprovacao')
    alert = { text: 'Aguardando aprovação', tone: 'amber' }

  const serviceTag = os.tipo_servico ? tipoServicoColor(os.tipo_servico) : null

  return (
    <div
      className={'wf-card' + (isActive ? ' is-active' : '')}
      onClick={() => onOpen?.(os)}
    >
      <div className={'wf-card__priority wf-card__priority--' + priority} />
      {os.fotos?.[0] && (
        <img
          src={os.fotos[0]}
          alt=""
          loading="lazy"
          className="wf-card__photo"
          onError={(e) => {
            // Hide gracefully if the URL 404s instead of showing a broken-image glyph.
            e.currentTarget.style.display = 'none'
          }}
        />
      )}
      <div className="wf-card__head">
        <span className="wf-card__id flex items-center gap-1.5">
          {os.numero}
          <WhatsAppStatusIcon status={os.whatsapp_status} at={os.whatsapp_status_at} size={12} />
        </span>
        <div className="wf-card__head-actions">
          <button
            type="button"
            onClick={(e) => e.stopPropagation()}
            className="wf-card__head-btn"
            aria-label={`Ações da OS ${os.numero}`}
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
