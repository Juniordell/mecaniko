'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { getOS } from '@/lib/api'
import {
  Avatar,
  Icon as DesignIcon,
  StatusBadge,
  fmtBR,
  fmtDateBR,
} from '@/components/primitives/Design'
import { Icon } from '@/components/primitives/Icon'
import { Drawer } from '@/components/primitives/Drawer'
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

  // Prefer the freshly-fetched data only when it matches the currently
  // selected osId. While switching cards, fall back to the initial (the
  // kanban card's payload) to avoid a flash of the previous OS's content.
  // Scroll-lock, Escape and focus-trap now come from the Drawer primitive.
  const data = os && os.id === osId ? os : initial

  const eyebrow = data ? (
    <span className="flex items-center gap-1.5">
      {data.numero} · criado {timeSince(data.criado_em)}
      <WhatsAppStatusIcon status={data.whatsapp_status} at={data.whatsapp_status_at} />
    </span>
  ) : (
    'Carregando…'
  )

  const title = data ? data.descricao_estruturada || 'Sem descrição' : 'Ordem de serviço'

  const footer = data ? (
    <Link href={`/os/${data.id}`} className="btn btn--primary btn--sm ml-auto">
      Abrir OS completa
    </Link>
  ) : undefined

  return (
    <Drawer open={!!osId} onClose={onClose} eyebrow={eyebrow} title={title} footer={footer}>
      {!data ? (
        loadError ? (
          <div
            role="alert"
            className="rounded-mk-lg border border-red-deep/20 bg-red-soft px-4 py-3 text-caption text-red-deep"
          >
            {loadError}
          </div>
        ) : (
          <div className="flex flex-col gap-4">
            <div className="flex items-center gap-3">
              <Skeleton height={36} width={36} rounded="pill" />
              <div className="flex-1 min-w-0 space-y-2">
                <Skeleton height={12} width={96} />
                <Skeleton height={18} width="70%" />
              </div>
              <Skeleton height={24} width={84} rounded="pill" />
            </div>
            <Skeleton height={96} rounded="lg" />
            <Skeleton height={140} rounded="lg" />
          </div>
        )
      ) : (
        <OSDrawerContent data={data} />
      )}
    </Drawer>
  )
}

function OSDrawerContent({ data }: { data: OrdemServico }) {
  const vehicleLabel = [data.veiculo_marca, data.veiculo_modelo, data.veiculo_ano]
    .filter(Boolean)
    .join(' · ')
  const totalPecas = Number(data.total_pecas ?? 0)
  const totalMaoObra = Number(data.total_mao_obra ?? 0)

  return (
    <>
      <div className="mb-4">
        <StatusBadge status={data.status} />
      </div>

      {/* Cliente · veículo */}
      <div className="drawer__sec">
        <div className="drawer__sec-title">Cliente · veículo</div>
        <div className="flex gap-3 items-center mb-3.5">
          <Avatar name={data.cliente_nome} size="md" />
          <div className="flex-1 min-w-0">
            <div className="text-body font-semibold text-ink-12">
              {data.cliente_nome ?? 'Cliente desconhecido'}
            </div>
          </div>
        </div>
        <dl className="kv-grid">
          <dt>Veículo</dt>
          <dd>{vehicleLabel || '—'}</dd>
          <dt>Placa</dt>
          <dd className="num font-semibold">{formatPlaca(data.veiculo_placa) || '—'}</dd>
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
                <span className="tag tag--mute">{data.tipo_servico.replace(/_/g, ' ')}</span>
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
          <p className="m-0 text-body text-ink-10 leading-relaxed">
            {data.descricao_estruturada}
          </p>
        </div>
      )}

      {/* Itens */}
      <div className="drawer__sec">
        <div className="drawer__sec-title">Itens da OS</div>
        {data.itens.length === 0 ? (
          <div className="text-caption text-ink-7 py-3">Nenhum item adicionado.</div>
        ) : (
          <>
            <div className="line-item text-micro text-ink-7 uppercase font-semibold">
              <span>Item</span>
              <span className="text-center">Qtde</span>
              <span className="text-right">Valor</span>
            </div>
            {data.itens.map((item) => (
              <div key={item.id} className="line-item">
                <span>
                  {item.tipo === 'peca' ? 'Peça — ' : 'M.O. — '}
                  {item.descricao}
                  {item.garantia_meses ? (
                    <span className="text-ink-7 text-micro ml-1">
                      · garantia {item.garantia_meses}m
                    </span>
                  ) : null}
                </span>
                <span className="line-item__qty text-center">{item.quantidade}</span>
                <span className="line-item__price">{fmtBR(Number(item.valor_total))}</span>
              </div>
            ))}
            <div className="flex justify-between pt-3 text-caption text-ink-7">
              <div>
                Peças: {fmtBR(totalPecas)} · M.O.: {fmtBR(totalMaoObra)}
              </div>
            </div>
            {Number(data.desconto) > 0 && (
              <div className="flex justify-between pt-1.5 text-caption text-orange">
                <span>Desconto</span>
                <span className="num">− {fmtBR(Number(data.desconto))}</span>
              </div>
            )}
            <div className="flex justify-between items-baseline pt-1.5 text-body font-semibold">
              <span>Total</span>
              <span className="num text-ink-12 text-h3">{fmtBR(Number(data.total))}</span>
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
              <Icon name="check" size={12} />
            </div>
            <div>
              <div className="timeline__txt">OS criada</div>
              <div className="timeline__time">{fmtDate(data.criado_em)}</div>
            </div>
          </div>

          {data.token_aprovacao && (
            <div className="timeline__item">
              <div className="timeline__dot timeline__dot--active">{DesignIcon.whats(12)}</div>
              <div>
                <div className="timeline__txt">
                  Orçamento enviado por WhatsApp
                  {data.aprovado_em && (
                    <span className="text-green-deep font-semibold"> · aprovado</span>
                  )}
                </div>
                {data.token_expira_em && (
                  <div className="timeline__time">Expira em {fmtDate(data.token_expira_em)}</div>
                )}
              </div>
            </div>
          )}

          {data.aprovado_em && (
            <div className="timeline__item">
              <div className="timeline__dot timeline__dot--active">
                <Icon name="check" size={12} />
              </div>
              <div>
                <div className="timeline__txt">
                  Cliente <strong>aprovou</strong> o orçamento
                </div>
                <div className="timeline__time">{fmtDate(data.aprovado_em)}</div>
              </div>
            </div>
          )}

          {data.status === 'em_andamento' && (
            <div className="timeline__item">
              <div className="timeline__dot timeline__dot--active">
                <Icon name="clock" size={12} />
              </div>
              <div>
                <div className="timeline__txt">Em execução</div>
              </div>
            </div>
          )}

          {data.status === 'concluida' && (
            <div className="timeline__item">
              <div className="timeline__dot timeline__dot--active">
                <Icon name="check" size={12} />
              </div>
              <div>
                <div className="timeline__txt">Serviço concluído</div>
              </div>
            </div>
          )}

          {data.status === 'pago' && (
            <div className="timeline__item">
              <div className="timeline__dot timeline__dot--active">
                <Icon name="check" size={12} />
              </div>
              <div>
                <div className="timeline__txt">
                  <strong>Pagamento confirmado</strong>
                  {data.nfse_numero && (
                    <span className="text-ink-7"> · NFS-e {data.nfse_numero}</span>
                  )}
                </div>
              </div>
            </div>
          )}

          {data.status === 'rascunho' && (
            <div className="timeline__item">
              <div className="timeline__dot">
                <Icon name="clock" size={12} />
              </div>
              <div>
                <div className="timeline__txt text-ink-7">Aguardando envio para aprovação</div>
              </div>
            </div>
          )}
        </div>
      </div>
    </>
  )
}
