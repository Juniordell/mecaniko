'use client'

import { useEffect, useState } from 'react'
import { getClientes, getClientesRetorno, criarCliente, downloadClientesCSV } from '@/lib/api'
import { SkeletonList } from '@/components/primitives/Skeleton'
import { LoadingDots } from '@/components/primitives/Spinner'
import { Avatar, Icon, fmtBRshort, fmtPhone } from '@/components/primitives/Design'
import { DataTable, type Column } from '@/components/primitives/DataTable'
import { EmptyState, EmptyIcon } from '@/components/primitives/EmptyState'
import { Modal } from '@/components/primitives/Modal'
import { FormField } from '@/components/primitives/FormField'
import { FormAlert } from '@/components/primitives/Form'
import { Button } from '@/components/primitives/Button'
import { useToast } from '@/components/primitives/Toast'
import type { ClienteListItem } from '@/lib/types'

type Tab = 'todos' | 'novos' | 'retorno'

export default function ClientesPage() {
  const toast = useToast()
  const [tab, setTab] = useState<Tab>('todos')
  const [clientes, setClientes] = useState<ClienteListItem[]>([])
  const [loading, setLoading] = useState(true)
  const [initialized, setInitialized] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [showNew, setShowNew] = useState(false)

  useEffect(() => {
    setLoading(true)
    setError(null)
    const fn = tab === 'retorno' ? getClientesRetorno : getClientes
    fn()
      .then((all) => {
        if (tab === 'novos') {
          // "Cliente novo" = total_os <= 1 (cadastrado mas com pouca interação)
          setClientes(all.filter((c) => (c.total_os ?? 0) <= 1))
        } else {
          setClientes(all)
        }
      })
      .catch((e) => setError(String(e)))
      .finally(() => {
        setLoading(false)
        setInitialized(true)
      })
  }, [tab])

  const ltvTotal = clientes.reduce((s, c) => s + Number(c.total_gasto), 0)

  const columns: Column<ClienteListItem>[] = [
    { key: 'avatar', header: '', width: '40px', render: (c) => <Avatar name={c.nome} size="sm" /> },
    {
      key: 'nome',
      header: 'Nome',
      width: '1.2fr',
      render: (c) => (
        <span>
          <div className="text-body font-semibold text-ink-12">{c.nome}</div>
          {tab === 'retorno' && <span className="tag tag--amber mt-1">Retorno em atraso</span>}
          {tab === 'novos' && <span className="tag tag--green mt-1">Cliente novo</span>}
        </span>
      ),
    },
    {
      key: 'whatsapp',
      header: 'WhatsApp',
      width: '1fr',
      render: (c) => <span className="num text-caption text-ink-9">{fmtPhone(c.telefone)}</span>,
    },
    {
      key: 'veiculos',
      header: 'Veículos',
      width: '70px',
      align: 'center',
      render: (c) => (
        <span className="num text-caption text-ink-9">{c.total_veiculos ?? '—'}</span>
      ),
    },
    {
      key: 'os',
      header: 'OS',
      width: '70px',
      align: 'center',
      render: (c) => <span className="num text-caption text-ink-9">{c.total_os}</span>,
    },
    {
      key: 'ultima',
      header: 'Última visita',
      width: '1fr',
      render: (c) => (
        <span className={`text-caption ${tab === 'retorno' ? 'text-orange' : 'text-ink-7'}`}>
          {c.ultima_visita ?? '—'}
        </span>
      ),
    },
    {
      key: 'ltv',
      header: 'LTV',
      width: '110px',
      align: 'right',
      render: (c) => (
        <span className="num text-body font-semibold text-ink-12">
          {fmtBRshort(Number(c.total_gasto))}
        </span>
      ),
    },
  ]

  return (
    <div className="content">
      <div className="page-header">
        <div>
          <h1 className="page-title">Clientes</h1>
          <p className="page-sub">
            {clientes.length} {clientes.length === 1 ? 'cliente' : 'clientes'}
            {tab === 'todos' && ltvTotal > 0 && ` · LTV total ${fmtBRshort(ltvTotal)}`}
            {loading && initialized && (
              <span className="ml-2 inline-flex items-center text-ink-7">
                <LoadingDots />
              </span>
            )}
          </p>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() =>
              downloadClientesCSV().catch(() =>
                toast.error('Falha ao exportar CSV', 'Tente novamente em alguns segundos.'),
              )
            }
            className="btn btn--ghost btn--sm"
            title="Baixar CSV com todos os clientes"
          >
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
              <polyline points="7 10 12 15 17 10" />
              <line x1="12" y1="15" x2="12" y2="3" />
            </svg>
            Exportar
          </button>
          <button
            type="button"
            onClick={() => setShowNew(true)}
            className="btn btn--primary btn--sm"
          >
            {Icon.plus(12)} Novo cliente
          </button>
        </div>
      </div>

      <div className="tabs">
        <button
          className={'tab ' + (tab === 'todos' ? 'tab--active' : '')}
          onClick={() => setTab('todos')}
        >
          Todos
          {tab === 'todos' && <span className="tab__count">{clientes.length}</span>}
        </button>
        <button
          className={'tab ' + (tab === 'novos' ? 'tab--active' : '')}
          onClick={() => setTab('novos')}
        >
          Novos
          {tab === 'novos' && <span className="tab__count">{clientes.length}</span>}
        </button>
        <button
          className={'tab ' + (tab === 'retorno' ? 'tab--active' : '')}
          onClick={() => setTab('retorno')}
        >
          Para retorno
          {tab === 'retorno' && <span className="tab__count">{clientes.length}</span>}
        </button>
      </div>

      {!initialized && loading && (
        <div className="hidden md:block">
          <SkeletonList rows={6} cols={5} />
        </div>
      )}
      {!initialized && loading && (
        <div className="md:hidden flex flex-col gap-2">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="card p-3.5 flex items-center gap-3">
              <div className="mk-skel w-8 h-8 rounded-full" />
              <div className="flex-1">
                <div className="mk-skel" style={{ height: 14, width: '70%' }} />
                <div className="h-1" />
                <div className="mk-skel" style={{ height: 11, width: '40%' }} />
              </div>
            </div>
          ))}
        </div>
      )}
      {error && (
        <p className="pt-4 text-caption text-red" role="alert" aria-live="polite">
          Erro: {error}
        </p>
      )}

      {initialized && !loading && !error && (
        <div
          className={`transition-opacity duration-150 ${loading ? 'opacity-50' : 'opacity-100'}`}
        >
          <DataTable<ClienteListItem>
            columns={columns}
            rows={clientes}
            getRowKey={(c) => c.id}
            getRowHref={(c) => `/clientes/${c.id}`}
            renderCard={(c) => (
              <div className="card p-3.5 flex items-center gap-3">
                <Avatar name={c.nome} size="md" />
                <div className="flex-1 min-w-0">
                  <div className="text-body font-semibold text-ink-12">{c.nome}</div>
                  <div className="num text-caption text-ink-7 mt-0.5">{c.telefone}</div>
                  <div className="text-micro text-ink-7 mt-1">
                    {c.total_os} OS · LTV {fmtBRshort(Number(c.total_gasto))}
                  </div>
                </div>
                {Icon.chev(12, 'right')}
              </div>
            )}
            empty={
              <EmptyState
                icon={EmptyIcon.users}
                title="Nenhum cliente"
                description={
                  tab === 'todos'
                    ? 'Cadastre um cliente ou crie uma OS pra começar a base.'
                    : 'Nenhum cliente neste filtro.'
                }
                action={
                  tab === 'todos' ? (
                    <Button variant="primary" size="sm" onClick={() => setShowNew(true)}>
                      {Icon.plus(12)} Novo cliente
                    </Button>
                  ) : undefined
                }
              />
            }
          />
        </div>
      )}

      {showNew && (
        <NewClienteModal
          onClose={() => setShowNew(false)}
          onCreated={(c) => {
            setShowNew(false)
            setClientes((prev) => [c, ...prev])
          }}
        />
      )}
    </div>
  )
}

function NewClienteModal({
  onClose,
  onCreated,
}: {
  onClose: () => void
  onCreated: (c: ClienteListItem) => void
}) {
  const [nome, setNome] = useState('')
  const [telefone, setTelefone] = useState('')
  const [email, setEmail] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    setError(null)
    try {
      const created = await criarCliente({
        nome: nome.trim(),
        telefone: telefone.trim(),
        email: email.trim() || null,
      })
      onCreated(created)
    } catch (err) {
      setError(String(err).replace(/^.*:\s*/, ''))
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal
      open
      onClose={onClose}
      title="Novo cliente"
      subtitle="Cadastre um cliente sem precisar criar uma OS."
    >
      <form onSubmit={submit} className="space-y-3">
        <FormField label="Nome">
          <input
            value={nome}
            onChange={(e) => setNome(e.target.value)}
            placeholder="João da Silva"
            className="input"
            autoFocus
            required
          />
        </FormField>
        <FormField label="WhatsApp">
          <input
            value={telefone}
            onChange={(e) => setTelefone(e.target.value)}
            placeholder="+5551999999999"
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            className="input"
            required
          />
        </FormField>
        <FormField label="Email" optional>
          <input
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="cliente@email.com"
            type="email"
            inputMode="email"
            autoComplete="email"
            autoCapitalize="none"
            className="input"
          />
        </FormField>
        {error && <FormAlert tone="error">{error}</FormAlert>}
        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="ghost" onClick={onClose}>
            Cancelar
          </Button>
          <Button type="submit" variant="primary" loading={saving}>
            {saving ? 'Criando…' : 'Criar cliente'}
          </Button>
        </div>
      </form>
    </Modal>
  )
}
