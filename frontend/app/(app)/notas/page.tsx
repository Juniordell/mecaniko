'use client'

import { useState } from 'react'
import Link from 'next/link'
import { downloadReciboPdf } from '@/lib/api'
import { useOSList } from '@/lib/cache'
import { SkeletonList } from '@/components/primitives/Skeleton'
import { fmtBR, fmtDateBR } from '@/components/primitives/Design'
import { EmptyState, EmptyIcon } from '@/components/primitives/EmptyState'
import { DataTable, type Column } from '@/components/primitives/DataTable'
import { PageShell } from '@/components/primitives/Layout'
import { FormAlert } from '@/components/primitives/Form'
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

  const docButtons = (o: OrdemServico) => (
    <span className="flex gap-1.5 justify-end">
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
          className="min-h-control-touch md:min-h-control-sm md:h-control-sm px-2.5 text-micro font-medium rounded-md bg-ink-11 text-white hover:bg-ink-12 transition-colors inline-flex items-center"
        >
          NFS-e
        </a>
      )}
    </span>
  )

  const columns: Column<OrdemServico>[] = [
    {
      key: 'os',
      header: 'OS',
      width: '90px',
      render: (o) => (
        <Link href={`/os/${o.id}`} className="num text-caption font-semibold text-ink-9">
          {o.numero}
        </Link>
      ),
    },
    {
      key: 'cliente',
      header: 'Cliente · veículo',
      width: '1.4fr',
      render: (o) => (
        <span>
          <div className="text-body font-semibold text-ink-12">{o.cliente_nome ?? '—'}</div>
          <div className="text-micro text-ink-7">
            {[o.veiculo_marca, o.veiculo_modelo].filter(Boolean).join(' ')}{' '}
            · <span className="num">{o.veiculo_placa ?? ''}</span>
          </div>
        </span>
      ),
    },
    {
      key: 'data',
      header: 'Data',
      width: '1fr',
      render: (o) => <span className="text-caption text-ink-9">{fmtDate(o.criado_em)}</span>,
    },
    {
      key: 'total',
      header: 'Total',
      width: '110px',
      align: 'right',
      render: (o) => (
        <span className="num text-body font-semibold text-ink-12">
          {fmtBR(Number(o.total))}
        </span>
      ),
    },
    {
      key: 'nfse',
      header: 'NFS-e',
      width: '130px',
      render: (o) =>
        o.nfse_numero ? (
          <span className="num text-micro font-semibold text-ink-11">{o.nfse_numero}</span>
        ) : (
          <span className="tag tag--mute">Sem nota fiscal</span>
        ),
    },
    { key: 'doc', header: 'Documento', width: '200px', align: 'right', render: docButtons },
  ]

  return (
    <PageShell
      title="Notas e recibos"
      subtitle={
        <>
            {pagas.length} {pagas.length === 1 ? 'OS paga' : 'OS pagas'}
            {pagas.length > 0 && ` · ${fmtBR(totalArrecadado)} arrecadado`}
            {comNfse > 0 && ` · ${comNfse} com NFS-e`}
        </>
      }
    >

      {finalError && (
        <FormAlert tone="danger" className="mb-4">
          Erro: {finalError}
        </FormAlert>
      )}

      {/* Fiscal setup callout — paid OS exist but none has an NFS-e number,
          which usually means the NFS-e provider isn't configured yet. */}
      {!loading && pagas.length > 0 && comNfse === 0 && (
        <div className="tag tag--blue block w-full px-4 py-3 mb-4 text-caption">
          <span className="font-semibold">NFS-e ainda não configurada.</span>{' '}
          Você já pode emitir recibos em PDF. Para emitir nota fiscal de
          serviço, configure o provedor em{' '}
          <Link href="/configuracoes" className="underline font-semibold">
            Configurações → Fiscal
          </Link>
          .
        </div>
      )}

      {loading && <SkeletonList rows={5} cols={6} />}

      {!loading && pagas.length === 0 && (
        <EmptyState
          icon={EmptyIcon.inbox}
          title="Nenhuma OS paga ainda"
          description="Quando uma ordem for finalizada e paga, ela aparece aqui pronta para gerar recibo ou NFS-e."
        />
      )}

      {!loading && pagas.length > 0 && (
        <DataTable<OrdemServico>
          columns={columns}
          rows={pagas}
          getRowKey={(o) => o.id}
          renderCard={(o) => (
            <div className="card p-3.5">
              <div className="flex items-center justify-between mb-1">
                <Link
                  href={`/os/${o.id}`}
                  className="font-mono text-caption font-semibold text-ink-12"
                >
                  {o.numero}
                </Link>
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
                  className="flex-1 h-control-touch text-caption font-medium rounded-md border border-line bg-surface text-ink-12 disabled:opacity-50"
                >
                  {busyId === o.id ? 'Gerando…' : 'Recibo (PDF)'}
                </button>
                {o.nfse_pdf_url && (
                  <a
                    href={o.nfse_pdf_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex-1 h-control-touch text-caption font-medium rounded-md bg-ink-12 text-white inline-flex items-center justify-center"
                  >
                    NFS-e
                  </a>
                )}
              </div>
            </div>
          )}
        />
      )}
    </PageShell>
  )
}
