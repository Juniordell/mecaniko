'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { getClientes, getClientesRetorno } from '@/lib/api'
import { Spinner } from '@/components/primitives/Spinner'
import { Avatar, Icon, fmtBR, fmtBRshort } from '@/components/primitives/Design'
import type { ClienteListItem } from '@/lib/types'

type Tab = 'todos' | 'retorno'

export default function ClientesPage() {
  const [tab, setTab] = useState<Tab>('todos')
  const [clientes, setClientes] = useState<ClienteListItem[]>([])
  const [loading, setLoading] = useState(true)
  const [initialized, setInitialized] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    setLoading(true)
    setError(null)
    const fn = tab === 'todos' ? getClientes : getClientesRetorno
    fn()
      .then(setClientes)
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
      </div>

      <div className="tabs">
        <button
          className={'tab ' + (tab === 'todos' ? 'tab--active' : '')}
          onClick={() => setTab('todos')}
        >
          Todos
          <span className="tab__count">{tab === 'todos' ? clientes.length : ''}</span>
        </button>
        <button
          className={'tab ' + (tab === 'retorno' ? 'tab--active' : '')}
          onClick={() => setTab('retorno')}
        >
          Para retorno
          <span className="tab__count">{tab === 'retorno' ? clientes.length : ''}</span>
        </button>
      </div>

      {!initialized && loading && (
        <div style={{ padding: 40, textAlign: 'center' }}>
          <Spinner />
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
          className="list hidden md:block"
          style={{ opacity: loading ? 0.5 : 1, transition: 'opacity .15s' }}
        >
          <div
            className="list__row list__row--head"
            style={{ gridTemplateColumns: '40px 1.2fr 1fr 80px 1fr 110px' }}
          >
            <span></span>
            <span>Nome</span>
            <span>WhatsApp</span>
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
                  gridTemplateColumns: '40px 1.2fr 1fr 80px 1fr 110px',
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
                </span>
                <span
                  className="num"
                  style={{ fontSize: 12, color: 'var(--ink-9)' }}
                >
                  {c.telefone}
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
          className="md:hidden"
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: 8,
            opacity: loading ? 0.5 : 1,
            transition: 'opacity .15s',
          }}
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

      <style jsx>{`
        @keyframes spin {
          to {
            transform: rotate(360deg);
          }
        }
      `}</style>
    </div>
  )
}
