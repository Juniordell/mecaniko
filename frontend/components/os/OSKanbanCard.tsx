'use client'

import type { CSSProperties } from 'react'
import type { OrdemServico } from '@/lib/types'
import { Avatar, fmtBRshort } from '@/components/primitives/Design'
import { Icon } from '@/components/primitives/Icon'
import { Tag } from '@/components/primitives/Tag'
import { WhatsAppStatusIcon } from './WhatsAppStatusIcon'
import {
  formatPlaca,
  timeSince,
  priorityFor,
  tipoServicoColor,
} from '@/lib/os-format'
// timeSince is reused for both the foot "since criado_em" chip and the
// progress-bar "since iniciado_em" label — same compact format ("3h", "12min").

interface Props {
  os: OrdemServico
  onOpen?: (os: OrdemServico) => void
  isActive?: boolean
  /** Drag state/plumbing from the board's useDraggable (optional). */
  isDragging?: boolean
  dragRef?: (el: HTMLElement | null) => void
  dragHandleProps?: Record<string, unknown>
  style?: CSSProperties
}

export function OSKanbanCard({
  os,
  onOpen,
  isActive,
  isDragging,
  dragRef,
  dragHandleProps,
  style,
}: Props) {
  const vehicleParts = [
    [os.veiculo_marca, os.veiculo_modelo].filter(Boolean).join(' '),
    os.veiculo_ano ? String(os.veiculo_ano) : null,
  ].filter(Boolean)
  const vehicleLabel = vehicleParts.join(' · ')

  const photoCount = os.fotos?.length ?? 0

  // Aging signal — only render the bar when we have a real iniciado_em.
  // Old rows (before the backend stamped this) get no bar instead of a
  // misleading fake one.
  const showProgress = os.status === 'em_andamento' && !!os.iniciado_em
  const elapsedH = showProgress
    ? (Date.now() - new Date(os.iniciado_em!).getTime()) / 3_600_000
    : 0
  // Linear fill across the "fresh" window 0–24h, capped at 100%.
  const progressPct = Math.min(100, (elapsedH / 24) * 100)
  // ≥24h red, ≥4h amber, else the normal blue→accent gradient.
  const progressTone: 'warn' | 'over' | null =
    elapsedH >= 24 ? 'over' : elapsedH >= 4 ? 'warn' : null

  const priority = priorityFor(os.status)

  // Alert only where it's true: an OS out for client approval. rascunho is
  // still a draft (nothing sent yet) — labelling it "Aguardando aprovação"
  // was the old contradiction the audit flagged.
  const awaitingApproval = os.status === 'aguardando_aprovacao'

  const serviceTag = os.tipo_servico ? tipoServicoColor(os.tipo_servico) : null

  return (
    <div
      ref={dragRef}
      style={style}
      className={
        'wf-card' +
        (isActive ? ' is-active' : '') +
        (isDragging ? ' is-dragging' : '')
      }
      onClick={() => onOpen?.(os)}
      {...dragHandleProps}
    >
      {/* Left bar is decorative reinforcement; the "Urgente" tag below
          carries the meaning so priority is never color-only. */}
      <div className={'wf-card__priority wf-card__priority--' + priority} aria-hidden="true" />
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
        {priority === 'hi' && <Tag tone="danger">Urgente</Tag>}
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
            <span className="num">{timeSince(os.iniciado_em!)}</span>
          </div>
          <div className="wf-card__progress">
            <div
              className={
                'wf-card__progress-fill' +
                (progressTone ? ' wf-card__progress-fill--' + progressTone : '')
              }
              style={{ width: progressPct + '%' }}
            />
          </div>
        </div>
      )}

      {awaitingApproval && (
        <div className="wf-card__alert">
          <Icon name="clock" size={12} />
          <span>Aguardando o cliente aprovar</span>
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
            <Icon name="clock" size={12} />
            <span className="num">{timeSince(os.criado_em)}</span>
          </span>
          {photoCount > 0 && (
            <span className="wf-card__foot-item">
              <Icon name="paperclip" size={12} />
              <span className="num">{photoCount}</span>
            </span>
          )}
        </div>
        <div className="wf-card__value">{fmtBRshort(Number(os.total))}</div>
      </div>
    </div>
  )
}
