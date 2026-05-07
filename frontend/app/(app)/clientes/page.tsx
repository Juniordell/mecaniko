'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { getClientes, getClientesRetorno, criarCliente, downloadClientesCSV } from '@/lib/api'
import { Spinner } from '@/components/primitives/Spinner'
import { SkeletonList } from '@/components/primitives/Skeleton'
import { Avatar, Icon, fmtBR, fmtBRshort, fmtPhone } from '@/components/primitives/Design'
import type { ClienteListItem } from '@/lib/types'

type Tab = 'todos' | 'novos' | 'retorno'

export default function ClientesPage() {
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

  return (
    <div className="content">
      <div className="page-header">
        <div>
          <h1 className="page-title">Clientes</h1>
          <p className="page-sub">
            {clientes.length} {clientes.length === 1 ? 'cliente' : 'clientes'}
            {tab === 'todos' && ltvTotal > 0 && ` · LTV total ${fmtBRshort(ltvTotal)}`}
            {loading && initialized && (
              <span
                style={{
                  marginLeft: 8,
                  display: 'inline-block',
                  width: 12,
                  height: 12,
                  border: '2px solid rgba(0,0,0,0.1)',
                  borderTopColor: 'var(--ink-7)',
                  borderRadius: '50%',
                  animation: 'spin 0.6s linear infinite',
                  verticalAlign: 'middle',
                }}
              />
            )}
          </p>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button
            type="button"
            onClick={() => downloadClientesCSV().catch(() => { /* silent */ })}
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
            <div key={i} className="card" style={{ padding: 14, display: 'flex', alignItems: 'center', gap: 12 }}>
              <div className="mk-skel" style={{ width: 32, height: 32, borderRadius: '50%' }} />
              <div style={{ flex: 1 }}>
                <div className="mk-skel" style={{ height: 14, width: '70%' }} />
                <div style={{ height: 4 }} />
                <div className="mk-skel" style={{ height: 11, width: '40%' }} />
              </div>
            </div>
          ))}
        </div>
      )}
      {error && (
        <p style={{ paddingTop: 16, fontSize: 13, color: 'var(--red)' }}>Erro: {error}</p>
      )}

      {initialized && !loading && !error && clientes.length === 0 && (
        <div className="empty">Nenhum cliente.</div>
      )}

      {/* Desktop list */}
      {clientes.length > 0 && (
        <div
          className={`list hidden md:block transition-opacity duration-150 ${
            loading ? 'opacity-50' : 'opacity-100'
          }`}
        >
          <div
            className="list__row list__row--head"
            style={{ gridTemplateColumns: '40px 1.2fr 1fr 70px 70px 1fr 110px' }}
          >
            <span></span>
            <span>Nome</span>
            <span>WhatsApp</span>
            <span style={{ textAlign: 'center' }}>Veículos</span>
            <span style={{ textAlign: 'center' }}>OS</span>
            <span>Última visita</span>
            <span style={{ textAlign: 'right' }}>LTV</span>
          </div>
          {clientes.map((c) => {
            return (
              <Link
                key={c.id}
                href={`/clientes/${c.id}`}
                className="list__row"
                style={{
                  gridTemplateColumns: '40px 1.2fr 1fr 70px 70px 1fr 110px',
                  cursor: 'pointer',
                }}
              >
                <Avatar name={c.nome} size="sm" />
                <span>
                  <div
                    style={{
                      fontSize: 13,
                      fontWeight: 600,
                      color: 'var(--ink-12)',
                    }}
                  >
                    {c.nome}
                  </div>
                  {tab === 'retorno' && (
                    <span
                      className="tag tag--amber"
                      style={{ marginTop: 4 }}
                    >
                      Retorno em atraso
                    </span>
                  )}
                  {tab === 'novos' && (
                    <span
                      className="tag tag--green"
                      style={{ marginTop: 4 }}
                    >
                      Cliente novo
                    </span>
                  )}
                </span>
                <span
                  className="num"
                  style={{ fontSize: 12, color: 'var(--ink-9)' }}
                >
                  {fmtPhone(c.telefone)}
                </span>
                <span
                  className="num"
                  style={{
                    fontSize: 12.5,
                    color: 'var(--ink-9)',
                    textAlign: 'center',
                  }}
                >
                  {c.total_veiculos ?? '—'}
                </span>
                <span
                  className="num"
                  style={{
                    fontSize: 12.5,
                    color: 'var(--ink-9)',
                    textAlign: 'center',
                  }}
                >
                  {c.total_os}
                </span>
                <span
                  style={{
                    fontSize: 12,
                    color: tab === 'retorno' ? 'var(--orange)' : 'var(--ink-7)',
                  }}
                >
                  {c.ultima_visita ?? '—'}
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
                  {fmtBRshort(Number(c.total_gasto))}
                </span>
              </Link>
            )
          })}
        </div>
      )}

      {/* Mobile cards */}
      {clientes.length > 0 && (
        <div
          className={`md:hidden flex flex-col gap-2 transition-opacity duration-150 ${
            loading ? 'opacity-50' : 'opacity-100'
          }`}
        >
          {clientes.map((c) => (
            <Link
              key={c.id}
              href={`/clientes/${c.id}`}
              className="card"
              style={{ padding: 14, display: 'flex', alignItems: 'center', gap: 12 }}
            >
              <Avatar name={c.nome} size="md" />
              <div style={{ flex: 1, minWidth: 0 }}>
                <div
                  style={{
                    fontSize: 13.5,
                    fontWeight: 600,
                    color: 'var(--ink-12)',
                  }}
                >
                  {c.nome}
                </div>
                <div
                  className="num"
                  style={{ fontSize: 12, color: 'var(--ink-7)', marginTop: 2 }}
                >
                  {c.telefone}
                </div>
                <div
                  style={{
                    fontSize: 11,
                    color: 'var(--ink-7)',
                    marginTop: 4,
                  }}
                >
                  {c.total_os} OS · LTV {fmtBRshort(Number(c.total_gasto))}
                </div>
              </div>
              {Icon.chev(12, 'right')}
            </Link>
          ))}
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
    <div
      className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <form
        onSubmit={submit}
        onClick={(e) => e.stopPropagation()}
        className="bg-surface border border-line rounded-xl max-w-md w-full p-5 space-y-3"
      >
        <h2 className="text-[15px] font-semibold text-gunmetal">Novo cliente</h2>
        <p className="text-[12px] text-mute">Cadastre um cliente sem precisar criar uma OS.</p>

        <div className="flex flex-col gap-1.5">
          <label className="text-xs font-semibold text-gunmetal">Nome</label>
          <input
            value={nome}
            onChange={(e) => setNome(e.target.value)}
            placeholder="João da Silva"
            className="h-[38px] px-3 bg-surface border border-line rounded-md text-sm text-gunmetal placeholder:text-faint focus:outline-none focus:border-gunmetal w-full"
            autoFocus
            required
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <label className="text-xs font-semibold text-gunmetal">WhatsApp</label>
          <input
            value={telefone}
            onChange={(e) => setTelefone(e.target.value)}
            placeholder="+5551999999999"
            type="tel"
            className="h-[38px] px-3 bg-surface border border-line rounded-md text-sm text-gunmetal placeholder:text-faint focus:outline-none focus:border-gunmetal w-full"
            required
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <label className="text-xs font-semibold text-gunmetal">Email <span className="text-faint font-normal">(opcional)</span></label>
          <input
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="cliente@email.com"
            type="email"
            className="h-[38px] px-3 bg-surface border border-line rounded-md text-sm text-gunmetal placeholder:text-faint focus:outline-none focus:border-gunmetal w-full"
          />
        </div>
        {error && <p className="text-[12px] text-red-500">{error}</p>}
        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="h-9 px-4 border border-line bg-surface text-[13px] font-medium text-gunmetal rounded-md hover:border-gunmetal transition-colors"
          >
            Cancelar
          </button>
          <button
            type="submit"
            disabled={saving}
            className="h-9 px-4 bg-gunmetal text-white text-[13px] font-semibold rounded-md hover:bg-black transition-colors disabled:opacity-50"
          >
            {saving ? 'Criando…' : 'Criar cliente'}
          </button>
        </div>
      </form>
    </div>
  )
}
