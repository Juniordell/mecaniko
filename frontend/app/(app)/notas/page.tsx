'use client'

import { useState } from 'react'
import Link from 'next/link'
import { downloadReciboPdf } from '@/lib/api'
import { useOSList } from '@/lib/cache'
import { SkeletonList } from '@/components/primitives/Skeleton'
import { fmtBR, fmtDateBR } from '@/components/primitives/Design'
import { EmptyState, EmptyIcon } from '@/components/primitives/EmptyState'
import type { OrdemServico } from '@/lib/types'

const fmtDate = (iso: string | null) => fmtDateBR(iso, 'medium')

export default function NotasPage() {
  const { data: orders = [], isLoading, error: loadError } = useOSList()
  const [error, setError] = useState<string | null>(null)
  const [busyId, setBusyId] = useState<string | null>(null)
  const loading = isLoading
  const finalError = error ?? (loadError ? String(loadError) : null)

  const pagas = orders.filter((o) => o.status === 'pago')
  const totalArrecadado = pagas.reduce((s, o) => s + Number(o.total), 0)
  const comNfse = pagas.filter((o) => o.nfse_numero).length

  const baixarRecibo = async (o: OrdemServico) => {
    setBusyId(o.id)
    try {
      await downloadReciboPdf(o.id, o.numero)
    } catch (err) {
      setError(String(err).replace(/^.*:\s*/, ''))
    } finally {
      setBusyId(null)
    }
  }

  return (
    <div className="content" style={{ maxWidth: 1080 }}>
      <div className="page-header">
        <div>
          <h1 className="page-title">Notas e recibos</h1>
          <p className="page-sub">
            {pagas.length} {pagas.length === 1 ? 'OS paga' : 'OS pagas'}
            {pagas.length > 0 && ` · ${fmtBR(totalArrecadado)} arrecadado`}
            {comNfse > 0 && ` · ${comNfse} com NFS-e`}
          </p>
        </div>
      </div>

      {finalError && <p className="text-body text-red mb-4" role="alert" aria-live="polite">Erro: {finalError}</p>}

      {loading && <SkeletonList rows={5} cols={6} />}

      {!loading && pagas.length === 0 && (
        <EmptyState
          icon={EmptyIcon.inbox}
          title="Nenhuma OS paga ainda"
          description="Quando uma ordem for finalizada e paga, ela aparece aqui pronta para gerar recibo ou NFS-e."
        />
      )}

      {!loading && pagas.length > 0 && (
        <>
          {/* Desktop list */}
          <div className="list hidden md:block">
            <div
              className="list__row list__row--head"
              style={{ gridTemplateColumns: '90px 1.4fr 1fr 110px 130px 200px' }}
            >
              <span>OS</span>
              <span>Cliente · veículo</span>
              <span>Data</span>
              <span style={{ textAlign: 'right' }}>Total</span>
              <span>NFS-e</span>
              <span style={{ textAlign: 'right' }}>Documento</span>
            </div>
            {pagas.map((o) => (
              <div
                key={o.id}
                className="list__row"
                style={{ gridTemplateColumns: '90px 1.4fr 1fr 110px 130px 200px' }}
              >
                <Link
                  href={`/os/${o.id}`}
                  className="num"
                  style={{ fontSize: 12.5, color: 'var(--ink-9)', fontWeight: 600 }}
                >
                  {o.numero}
                </Link>
                <span>
                  <div style={{ fontSize: 13, color: 'var(--ink-12)', fontWeight: 600 }}>
                    {o.cliente_nome ?? '—'}
                  </div>
                  <div style={{ fontSize: 11.5, color: 'var(--ink-7)' }}>
                    {[o.veiculo_marca, o.veiculo_modelo].filter(Boolean).join(' ')}{' '}
                    · <span className="num">{o.veiculo_placa ?? ''}</span>
                  </div>
                </span>
                <span style={{ fontSize: 12, color: 'var(--ink-9)' }}>
                  {fmtDate(o.criado_em)}
                </span>
                <span
                  className="num"
                  style={{
                    fontSize: 13,
                    color: 'var(--ink-12)',
                    fontWeight: 600,
                    textAlign: 'right',
                  }}
                >
                  {fmtBR(Number(o.total))}
                </span>
                <span style={{ fontSize: 11.5 }}>
                  {o.nfse_numero ? (
                    <span className="num" style={{ color: 'var(--ink-11)', fontWeight: 600 }}>
                      {o.nfse_numero}
                    </span>
                  ) : (
                    <span className="tag tag--mute">Sem nota fiscal</span>
                  )}
                </span>
                <span style={{ display: 'flex', gap: 6, justifyContent: 'flex-end' }}>
                  <button
                    onClick={() => baixarRecibo(o)}
                    disabled={busyId === o.id}
                    className="min-h-control-touch md:min-h-control-sm md:h-control-sm px-2.5 text-micro font-medium rounded-md border border-line bg-surface text-ink-12 hover:border-ink-12 transition-colors disabled:opacity-50 inline-flex items-center"
                  >
                    {busyId === o.id ? 'Gerando…' : 'Recibo (PDF)'}
                  </button>
                  {o.nfse_pdf_url && (
                    <a
                      href={o.nfse_pdf_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="min-h-control-touch md:min-h-control-sm md:h-control-sm px-2.5 text-micro font-medium rounded-md bg-ink-12 text-white hover:bg-ink-12 transition-colors inline-flex items-center"
                    >
                      NFS-e
                    </a>
                  )}
                </span>
              </div>
            ))}
          </div>

          {/* Mobile cards */}
          <div className="md:hidden flex flex-col gap-2">
            {pagas.map((o) => (
              <div key={o.id} className="card" style={{ padding: 14 }}>
                <div className="flex items-center justify-between mb-1">
                  <span className="font-mono text-caption font-semibold text-ink-12">
                    {o.numero}
                  </span>
                  <span className="num font-semibold text-ink-12 text-body">
                    {fmtBR(Number(o.total))}
                  </span>
                </div>
                <div className="text-caption text-ink-12 font-medium truncate">
                  {o.cliente_nome ?? '—'}
                </div>
                <div className="text-micro text-ink-7 mt-0.5">
                  {fmtDate(o.criado_em)}
                  {o.nfse_numero && (
                    <>
                      {' · '}NFS-e <span className="num">{o.nfse_numero}</span>
                    </>
                  )}
                </div>
                <div className="flex gap-2 mt-3 pt-2 border-t border-line-soft">
                  <button
                    onClick={() => baixarRecibo(o)}
                    disabled={busyId === o.id}
                    className="flex-1 h-control text-micro font-medium rounded-md border border-line bg-surface text-ink-12 disabled:opacity-50"
                  >
                    {busyId === o.id ? 'Gerando…' : 'Recibo (PDF)'}
                  </button>
                  {o.nfse_pdf_url && (
                    <a
                      href={o.nfse_pdf_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex-1 h-control text-micro font-medium rounded-md bg-ink-12 text-white inline-flex items-center justify-center"
                    >
                      NFS-e
                    </a>
                  )}
                </div>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  )
}
