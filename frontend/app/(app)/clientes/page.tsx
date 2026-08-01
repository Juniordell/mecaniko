'use client'

import { useState } from 'react'
import { criarCliente, downloadClientesCSV } from '@/lib/api'
import { useClientes, useClientesRetorno, mutateClientes } from '@/lib/cache'
import { Avatar, fmtBRshort, fmtPhone } from '@/components/primitives/Design'
import { Icon } from '@/components/primitives/Icon'
import { DataTable, type Column } from '@/components/primitives/DataTable'
import { EmptyState, EmptyIcon } from '@/components/primitives/EmptyState'
import { CollectionShell } from '@/components/primitives/Collection'
import { Tabs, TabPanel } from '@/components/primitives/Tabs'
import { Modal } from '@/components/primitives/Modal'
import { FormField } from '@/components/primitives/FormField'
import { FormAlert } from '@/components/primitives/Form'
import { Button } from '@/components/primitives/Button'
import { PhoneInput } from '@/components/primitives/MaskedInputs'
import { Tag } from '@/components/primitives/Tag'
import { useToast } from '@/components/primitives/Toast'
import type { ClienteListItem } from '@/lib/types'

type Tab = 'todos' | 'novos' | 'retorno'

export default function ClientesPage() {
  const toast = useToast()
  const [tab, setTab] = useState<Tab>('todos')
  const [showNew, setShowNew] = useState(false)

  const all = useClientes()
  const retorno = useClientesRetorno()

  const todos = all.data ?? []
  const novos = todos.filter((c) => (c.total_os ?? 0) <= 1)
  const retornoRows = retorno.data ?? []

  const ltvTotal = todos.reduce((s, c) => s + Number(c.total_gasto), 0)

  const columns = (t: Tab): Column<ClienteListItem>[] => [
    { key: 'avatar', header: '', width: '40px', render: (c) => <Avatar name={c.nome} size="sm" /> },
    {
      key: 'nome',
      header: 'Nome',
      width: '1.2fr',
      render: (c) => (
        <span>
          <div className="text-body font-semibold text-ink-12">{c.nome}</div>
          {t === 'retorno' && <Tag tone="warn" className="mt-1">Retorno em atraso</Tag>}
          {t === 'novos' && <Tag tone="success" className="mt-1">Cliente novo</Tag>}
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
      render: (c) => <span className="num text-caption text-ink-9">{c.total_veiculos ?? '—'}</span>,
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
        <span className={`text-caption ${t === 'retorno' ? 'text-orange' : 'text-ink-7'}`}>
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
        <span className="num text-body font-semibold text-ink-12">{fmtBRshort(Number(c.total_gasto))}</span>
      ),
    },
  ]

  const renderBucket = (t: Tab) => {
    const rows = t === 'retorno' ? retornoRows : t === 'novos' ? novos : todos
    const src = t === 'retorno' ? retorno : all
    return (
      <DataTable<ClienteListItem>
        columns={columns(t)}
        rows={rows}
        getRowKey={(c) => c.id}
        getRowHref={(c) => `/clientes/${c.id}`}
        loading={src.isLoading}
        error={src.error ? 'Não foi possível carregar os clientes.' : undefined}
        onRetry={() => src.mutate()}
        renderCard={(c) => (
          <div className="card p-3.5 flex items-center gap-3">
            <Avatar name={c.nome} size="md" />
            <div className="flex-1 min-w-0">
              <div className="text-body font-semibold text-ink-12">{c.nome}</div>
              <div className="num text-caption text-ink-7 mt-0.5">{fmtPhone(c.telefone)}</div>
              <div className="text-micro text-ink-7 mt-1">
                {c.total_os} OS · LTV {fmtBRshort(Number(c.total_gasto))}
              </div>
            </div>
            <Icon name="chevron-right" size={12} />
          </div>
        )}
        empty={
          <EmptyState
            icon={EmptyIcon.users}
            title="Nenhum cliente"
            description={
              t === 'todos'
                ? 'Cadastre um cliente ou crie uma OS pra começar a base.'
                : 'Nenhum cliente neste filtro.'
            }
            action={
              t === 'todos' ? (
                <Button variant="primary" size="sm" onClick={() => setShowNew(true)} iconLeft={<Icon name="plus" size={12} />}>
                  Novo cliente
                </Button>
              ) : undefined
            }
          />
        }
      />
    )
  }

  return (
    <CollectionShell
      title="Clientes"
      subtitle={
        ltvTotal > 0
          ? `${todos.length} ${todos.length === 1 ? 'cliente' : 'clientes'} · LTV total ${fmtBRshort(ltvTotal)}`
          : `${todos.length} ${todos.length === 1 ? 'cliente' : 'clientes'}`
      }
      actions={
        <>
          <Button
            variant="ghost"
            size="sm"
            iconLeft={<Icon name="download" size={12} />}
            onClick={() =>
              downloadClientesCSV().catch(() =>
                toast.error('Falha ao exportar CSV', 'Tente novamente em alguns segundos.'),
              )
            }
          >
            Exportar
          </Button>
          <Button variant="primary" size="sm" onClick={() => setShowNew(true)} iconLeft={<Icon name="plus" size={12} />}>
            Novo cliente
          </Button>
        </>
      }
    >
      <Tabs
        aria-label="Filtrar clientes"
        value={tab}
        onChange={setTab}
        className="mb-4"
        items={[
          { value: 'todos', label: 'Todos', count: todos.length },
          { value: 'novos', label: 'Novos', count: novos.length },
          { value: 'retorno', label: 'Para retorno', count: retornoRows.length },
        ]}
      >
        <TabPanel value="todos">{renderBucket('todos')}</TabPanel>
        <TabPanel value="novos">{renderBucket('novos')}</TabPanel>
        <TabPanel value="retorno">{renderBucket('retorno')}</TabPanel>
      </Tabs>

      {showNew && (
        <NewClienteModal
          onClose={() => setShowNew(false)}
          onCreated={() => {
            setShowNew(false)
            void mutateClientes()
          }}
        />
      )}
    </CollectionShell>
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
  const [fieldErr, setFieldErr] = useState<{ nome?: string; telefone?: string }>({})

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    const errs: typeof fieldErr = {}
    if (!nome.trim()) errs.nome = 'Informe o nome do cliente.'
    if (!telefone.trim()) errs.telefone = 'Informe o WhatsApp.'
    setFieldErr(errs)
    if (Object.keys(errs).length > 0) return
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
    <Modal open onClose={onClose} title="Novo cliente" subtitle="Cadastre um cliente sem precisar criar uma OS.">
      <form onSubmit={submit} className="space-y-3">
        <FormField label="Nome" error={fieldErr.nome}>
          <input
            value={nome}
            onChange={(e) => setNome(e.target.value)}
            placeholder="João da Silva"
            className="input"
            autoFocus
          />
        </FormField>
        <FormField label="WhatsApp" error={fieldErr.telefone}>
          <PhoneInput value={telefone} onChange={setTelefone} />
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
        {error && <FormAlert tone="danger">{error}</FormAlert>}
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
