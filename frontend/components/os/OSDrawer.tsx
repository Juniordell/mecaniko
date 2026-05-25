'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { getOS } from '@/lib/api'
import {
  Avatar,
  Icon,
  StatusBadge,
  fmtBR,
  fmtDateBR,
} from '@/components/primitives/Design'
import { Skeleton } from '@/components/primitives/Skeleton'
import { formatPlaca, timeSinceLong as timeSince } from '@/lib/os-format'
import { WhatsAppStatusIcon } from './WhatsAppStatusIcon'
import type { OrdemServico } from '@/lib/types'

const fmtDate = (iso: string | null) => fmtDateBR(iso, 'datetime')

interface OSDrawerProps {
  osId: string | null
  initial?: OrdemServico | null
  onClose: () => void
}

export function OSDrawer({ osId, initial, onClose }: OSDrawerProps) {
  const [os, setOs] = useState<OrdemServico | null>(null)
  const [loadError, setLoadError] = useState<string | null>(null)

  useEffect(() => {
    if (!osId) {
      setOs(null)
      setLoadError(null)
      return
    }
    setLoadError(null)
    getOS(osId)
      .then(setOs)
      .catch((err) => {
        setLoadError(err instanceof Error ? err.message : 'Não foi possível carregar esta OS.')
      })
  }, [osId])

  // Lock body scroll while drawer is open
  useEffect(() => {
    if (osId) {
      const prev = document.body.style.overflow
      document.body.style.overflow = 'hidden'
      return () => {
        document.body.style.overflow = prev
      }
    }
  }, [osId])

  // Close on Escape
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    if (osId) {
      document.addEventListener('keydown', handler)
      return () => document.removeEventListener('keydown', handler)
    }
  }, [osId, onClose])

  if (!osId) return null

  // Prefer the freshly-fetched data only when it matches the currently
  // selected osId. While switching cards, fall back to the initial (the
  // kanban card's payload) to avoid a flash of the previous OS's content.
  const data = os && os.id === osId ? os : initial

  if (!data) {
    return (
      <>
        <div className="drawer-bg" onClick={onClose} />
        <div className="drawer">
          <div style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 16 }}>
            {loadError ? (
              <div
                role="alert"
                className="rounded-mk-lg border border-red-deep/20 bg-red-soft px-4 py-3 text-caption text-red-deep"
              >
                {loadError}
              </div>
            ) : (
              <>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <Skeleton height={36} width={36} rounded="pill" />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <Skeleton height={12} width={96} />
                    <div style={{ height: 8 }} />
                    <Skeleton height={18} width="70%" />
                  </div>
                  <Skeleton height={24} width={84} rounded="pill" />
                </div>
                <Skeleton height={96} rounded="lg" />
                <Skeleton height={140} rounded="lg" />
              </>
            )}
          </div>
        </div>
      </>
    )
  }

  const vehicleLabel = [data.veiculo_marca, data.veiculo_modelo, data.veiculo_ano]
    .filter(Boolean)
    .join(' · ')

  const totalPecas = Number(data.total_pecas ?? 0)
  const totalMaoObra = Number(data.total_mao_obra ?? 0)

  return (
    <>
      <div className="drawer-bg" onClick={onClose} />
      <div className="drawer" role="dialog" aria-modal="true">
        <div className="drawer__head">
          <button
            className="icon-btn"
            onClick={onClose}
            aria-label="Fechar OS"
            title="Fechar"
          >
            {Icon.x(13)}
          </button>
          <div className="drawer__head-meta">
            <div className="drawer__id flex items-center gap-1.5">
              {data.numero} · criado {timeSince(data.criado_em)}
              <WhatsAppStatusIcon status={data.whatsapp_status} at={data.whatsapp_status_at} />
            </div>
            <div className="drawer__title">
              {data.descricao_estruturada || 'Sem descrição'}
            </div>
          </div>
          <StatusBadge status={data.status} />
          <button className="icon-btn" aria-label="Mais ações" title="Mais">
            {Icon.more(13)}
          </button>
        </div>

        <div className="drawer__body">
          {/* Cliente · veículo */}
          <div className="drawer__sec">
            <div className="drawer__sec-title">Cliente · veículo</div>
            <div
              style={{
                display: 'flex',
                gap: 12,
                alignItems: 'center',
                marginBottom: 14,
              }}
            >
              <Avatar name={data.cliente_nome} size="md" />
              <div style={{ flex: 1, minWidth: 0 }}>
                <div
                  style={{
                    fontSize: 13.5,
                    fontWeight: 600,
                    color: 'var(--ink-12)',
                  }}
                >
                  {data.cliente_nome ?? 'Cliente desconhecido'}
                </div>
              </div>
              <button className="btn btn--ghost btn--sm">
                {Icon.whats(12)} Mensagem
              </button>
            </div>
            <dl className="kv-grid">
              <dt>Veículo</dt>
              <dd>{vehicleLabel || '—'}</dd>
              <dt>Placa</dt>
              <dd className="num" style={{ fontWeight: 600 }}>
                {formatPlaca(data.veiculo_placa) || '—'}
              </dd>
              {data.veiculo_cor && (
                <>
                  <dt>Cor</dt>
                  <dd>{data.veiculo_cor}</dd>
                </>
              )}
              {data.quilometragem !== null && data.quilometragem !== undefined && (
                <>
                  <dt>Quilometragem</dt>
                  <dd className="num">{data.quilometragem.toLocaleString('pt-BR')} km</dd>
                </>
              )}
              {data.tipo_servico && (
                <>
                  <dt>Tipo</dt>
                  <dd>
                    <span className="tag tag--mute">
                      {data.tipo_servico.replace(/_/g, ' ')}
                    </span>
                  </dd>
                </>
              )}
              {data.mecanico_nome && (
                <>
                  <dt>Mecânico</dt>
                  <dd>{data.mecanico_nome}</dd>
                </>
              )}
            </dl>
          </div>

          {/* Diagnóstico */}
          {data.descricao_estruturada && (
            <div className="drawer__sec">
              <div className="drawer__sec-title">Diagnóstico</div>
              <p
                style={{
                  margin: 0,
                  fontSize: 13,
                  color: 'var(--ink-10)',
                  lineHeight: 1.55,
                }}
              >
                {data.descricao_estruturada}
              </p>
            </div>
          )}

          {/* Itens */}
          <div className="drawer__sec">
            <div className="drawer__sec-title">Itens da OS</div>
            {data.itens.length === 0 ? (
              <div
                style={{
                  fontSize: 12.5,
                  color: 'var(--ink-6)',
                  padding: '12px 0',
                }}
              >
                Nenhum item adicionado.
              </div>
            ) : (
              <>
                <div
                  className="line-item"
                  style={{
                    fontSize: 11,
                    color: 'var(--ink-7)',
                    textTransform: 'uppercase',
                    letterSpacing: '0.04em',
                    fontWeight: 600,
                  }}
                >
                  <span>Item</span>
                  <span style={{ textAlign: 'center' }}>Qtde</span>
                  <span style={{ textAlign: 'right' }}>Valor</span>
                </div>
                {data.itens.map((item) => (
                  <div key={item.id} className="line-item">
                    <span>
                      {item.tipo === 'peca' ? 'Peça — ' : 'M.O. — '}
                      {item.descricao}
                      {item.garantia_meses ? (
                        <span style={{ color: 'var(--ink-7)', fontSize: 11, marginLeft: 4 }}>
                          · garantia {item.garantia_meses}m
                        </span>
                      ) : null}
                    </span>
                    <span
                      className="line-item__qty"
                      style={{ textAlign: 'center' }}
                    >
                      {item.quantidade}
                    </span>
                    <span className="line-item__price">
                      {fmtBR(Number(item.valor_total))}
                    </span>
                  </div>
                ))}
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    padding: '12px 0 0',
                    fontSize: 13,
                    fontWeight: 650,
                  }}
                >
                  <div style={{ fontSize: 12, color: 'var(--ink-7)' }}>
                    Peças: {fmtBR(totalPecas)} · M.O.: {fmtBR(totalMaoObra)}
                  </div>
                </div>
                {Number(data.desconto) > 0 && (
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      padding: '6px 0 0',
                      fontSize: 12,
                      color: 'var(--orange)',
                    }}
                  >
                    <span>Desconto</span>
                    <span className="num">− {fmtBR(Number(data.desconto))}</span>
                  </div>
                )}
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    padding: '6px 0 0',
                    fontSize: 13,
                    fontWeight: 650,
                  }}
                >
                  <span>Total</span>
                  <span
                    className="num"
                    style={{ color: 'var(--ink-12)', fontSize: 16 }}
                  >
                    {fmtBR(Number(data.total))}
                  </span>
                </div>
              </>
            )}
          </div>

          {/* Linha do tempo */}
          <div className="drawer__sec">
            <div className="drawer__sec-title">Linha do tempo</div>
            <div className="timeline">
              <div className="timeline__item">
                <div className="timeline__dot timeline__dot--active">
                  {Icon.check(10)}
                </div>
                <div>
                  <div className="timeline__txt">OS criada</div>
                  <div className="timeline__time">
                    {fmtDate(data.criado_em)}
                  </div>
                </div>
              </div>

              {data.token_aprovacao && (
                <div className="timeline__item">
                  <div className="timeline__dot timeline__dot--active">
                    {Icon.whats(10)}
                  </div>
                  <div>
                    <div className="timeline__txt">
                      Orçamento enviado por WhatsApp
                      {data.aprovado_em && (
                        <span
                          style={{ color: 'var(--green-deep)', fontWeight: 600 }}
                        >
                          {' '}
                          · aprovado
                        </span>
                      )}
                    </div>
                    {data.token_expira_em && (
                      <div className="timeline__time">
                        Expira em {fmtDate(data.token_expira_em)}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {data.aprovado_em && (
                <div className="timeline__item">
                  <div className="timeline__dot timeline__dot--active">
                    {Icon.check(10)}
                  </div>
                  <div>
                    <div className="timeline__txt">
                      Cliente <strong>aprovou</strong> o orçamento
                    </div>
                    <div className="timeline__time">
                      {fmtDate(data.aprovado_em)}
                    </div>
                  </div>
                </div>
              )}

              {data.status === 'em_andamento' && (
                <div className="timeline__item">
                  <div className="timeline__dot timeline__dot--active">
                    {Icon.clock(10)}
                  </div>
                  <div>
                    <div className="timeline__txt">Em execução</div>
                  </div>
                </div>
              )}

              {data.status === 'concluida' && (
                <div className="timeline__item">
                  <div className="timeline__dot timeline__dot--active">
                    {Icon.check(10)}
                  </div>
                  <div>
                    <div className="timeline__txt">Serviço concluído</div>
                  </div>
                </div>
              )}

              {data.status === 'pago' && (
                <div className="timeline__item">
                  <div className="timeline__dot timeline__dot--active">
                    {Icon.check(10)}
                  </div>
                  <div>
                    <div className="timeline__txt">
                      <strong>Pagamento confirmado</strong>
                      {data.nfse_numero && (
                        <span style={{ color: 'var(--ink-7)' }}>
                          {' '}
                          · NFS-e {data.nfse_numero}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {data.status === 'rascunho' && (
                <div className="timeline__item">
                  <div className="timeline__dot">{Icon.clock(10)}</div>
                  <div>
                    <div
                      className="timeline__txt"
                      style={{ color: 'var(--ink-7)' }}
                    >
                      Aguardando envio para aprovação
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="drawer__foot">
          <Link href={`/os/${data.id}`} className="btn btn--quiet btn--sm">
            Ver tudo →
          </Link>
          <div style={{ flex: 1 }} />
          <Link href={`/os/${data.id}`} className="btn btn--primary btn--sm">
            Abrir OS completa
          </Link>
        </div>
      </div>
    </>
  )
}
