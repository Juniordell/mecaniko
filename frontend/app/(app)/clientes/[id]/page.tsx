'use client'

import { useState } from 'react'
import { useParams } from 'next/navigation'
import Link from 'next/link'
import { updateCliente, criarVeiculo } from '@/lib/api'
import { useCliente, useOSList, mutateOSList } from '@/lib/cache'
import { Skeleton } from '@/components/primitives/Skeleton'
import { Avatar, fmtPhone, fmtBRshort, fmtDateBR } from '@/components/primitives/Design'
import { SettingsCard, FieldGrid, FormAlert } from '@/components/primitives/Form'
import { FormField } from '@/components/primitives/FormField'
import { PageShell } from '@/components/primitives/Layout'
import { EmptyState, EmptyIcon } from '@/components/primitives/EmptyState'
import { Button } from '@/components/primitives/Button'
import { useToast } from '@/components/primitives/Toast'
import type { ClienteDetalhe, OrdemServico } from '@/lib/types'

export default function ClienteDetailPage() {
  const params = useParams()
  const id = params.id as string
  const toast = useToast()
  const [saveState, setSaveState] = useState<{
    field: 'nome' | 'telefone' | 'email'
    status: 'saving' | 'saved' | 'error'
    message?: string
  } | null>(null)

  const { data: cliente, isLoading, error: loadError, mutate: mutateThis } = useCliente(id)
  const { data: allOs = [] } = useOSList()
  const loading = isLoading
  const error = loadError ? String(loadError) : null

  const handleBlur = async (field: 'nome' | 'telefone' | 'email', value: string) => {
    if (!cliente) return
    const current = field === 'email' ? (cliente.email ?? '') : cliente[field]
    if (value === current) return
    setSaveState({ field, status: 'saving' })
    try {
      await updateCliente(id, { [field]: value })
      setSaveState({ field, status: 'saved' })
      // Refresh the cliente cache so the form picks up the canonical value
      void mutateThis()
      window.setTimeout(() => {
        setSaveState((state) =>
          state?.field === field && state.status === 'saved' ? null : state,
        )
      }, 2200)
    } catch (err) {
      const message = 'Não foi possível salvar este campo.'
      setSaveState({ field, status: 'error', message })
      toast.error('Falha ao salvar', `Verifique sua conexão e tente novamente`)
    }
  }

  if (loading) return (
    <PageShell title="Cliente" subtitle="Carregando..." maxWidth="max-w-2xl">
        <div className="flex items-center gap-4">
          <Skeleton height={48} width={48} rounded="pill" />
          <div className="flex-1">
            <Skeleton height={20} width="60%" />
            <div className="h-2" />
            <Skeleton height={12} width="40%" />
          </div>
        </div>
        <Skeleton height={120} rounded="lg" />
        <Skeleton height={180} rounded="lg" />
    </PageShell>
  )
  if (error) {
    return (
      <PageShell title="Cliente" subtitle="Não foi possível carregar" maxWidth="max-w-2xl">
        <FormAlert tone="error">Erro: {error}</FormAlert>
      </PageShell>
    )
  }
  if (!cliente) return null

  return (
    <PageShell
      title={cliente.nome}
      subtitle={<span className="font-mono">{fmtPhone(cliente.telefone)}</span>}
      maxWidth="max-w-2xl"
      actions={<Avatar name={cliente.nome} size="xl" />}
    >
      <div className="space-y-6">
        {/* Dados */}
        <SettingsCard title="Dados do cliente">
          <FormField label="Nome" hint={saveHint(saveState, 'nome')}>
            <input
              className="input"
              defaultValue={cliente.nome}
              onBlur={(e) => handleBlur('nome', e.target.value)}
            />
          </FormField>
          <FormField label="Telefone" hint={saveHint(saveState, 'telefone')}>
            <input
              className="input"
              defaultValue={cliente.telefone}
              onBlur={(e) => handleBlur('telefone', e.target.value)}
              type="tel"
              inputMode="tel"
              autoComplete="tel-national"
            />
          </FormField>
          <FormField label="Email" hint={saveHint(saveState, 'email')}>
            <input
              className="input"
              defaultValue={cliente.email ?? ''}
              onBlur={(e) => handleBlur('email', e.target.value)}
              placeholder="—"
              type="email"
              inputMode="email"
              autoComplete="email"
              autoCapitalize="none"
            />
          </FormField>
        </SettingsCard>

        {/* Veículos */}
        <VeiculosCard
          cliente={cliente}
          allOs={allOs}
          onAdded={(v) => {
            // Optimistic update + revalidate from server. mutateOSList ensures
            // any other page watching the OS list refreshes too.
            void mutateThis({
              ...cliente,
              veiculos: [...cliente.veiculos, { ...v, total_os: 0, ultima_visita: null }],
            }, { revalidate: true })
            void mutateOSList()
          }}
        />
      </div>
    </PageShell>
  )
}

function saveHint(
  state: {
    field: 'nome' | 'telefone' | 'email'
    status: 'saving' | 'saved' | 'error'
    message?: string
  } | null,
  field: 'nome' | 'telefone' | 'email',
) {
  if (!state || state.field !== field) return null
  if (state.status === 'saving') return <span>Salvando...</span>
  if (state.status === 'saved') return <span className="text-green">Salvo</span>
  return <span className="text-red">{state.message ?? 'Erro ao salvar'}</span>
}

function VeiculosCard({
  cliente,
  allOs,
  onAdded,
}: {
  cliente: ClienteDetalhe
  allOs: OrdemServico[]
  onAdded: (v: { id: string; placa: string; marca: string; modelo: string; ano: number }) => void
}) {
  const [showForm, setShowForm] = useState(false)
  const [openVeiculoId, setOpenVeiculoId] = useState<string | null>(null)
  return (
    <SettingsCard
      title="Veículos"
      action={
        !showForm ? (
          <button
            onClick={() => setShowForm(true)}
            className="text-caption font-medium text-blue hover:text-blue-deep"
          >
            + Veículo
          </button>
        ) : undefined
      }
    >
      <div className="space-y-2.5">
        {cliente.veiculos.map((v) => {
          const isOpen = openVeiculoId === v.id
          const veiculoOs = allOs
            .filter((o) => o.veiculo_id === v.id)
            .sort((a, b) => (b.criado_em > a.criado_em ? 1 : -1))
          return (
            <div key={v.id} className="bg-surface-2 border border-line-soft rounded-mk-md overflow-hidden">
              <button
                type="button"
                onClick={() => setOpenVeiculoId(isOpen ? null : v.id)}
                className="w-full p-4 text-left hover:bg-surface transition-colors"
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="font-mono text-body font-semibold text-ink-12 tracking-wider">{v.placa}</span>
                  <div className="flex items-center gap-2">
                    <span className="text-caption text-ink-7">{v.total_os} OS</span>
                    <svg
                      width="11"
                      height="11"
                      viewBox="0 0 12 12"
                      fill="none"
                      style={{
                        transform: isOpen ? 'rotate(180deg)' : 'none',
                        transition: 'transform .12s',
                      }}
                    >
                      <path d="M3 5l3 3 3-3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </div>
                </div>
                <p className="text-body text-ink-9">{v.marca} {v.modelo} · {v.ano}</p>
                <p className="text-caption text-ink-7 mt-1">Última visita: {v.ultima_visita ?? 'Nunca'}</p>
              </button>
              {isOpen && veiculoOs.length > 0 && (
                <VeiculoHistorico osList={veiculoOs.slice(0, 5)} />
              )}
              {isOpen && veiculoOs.length === 0 && (
                <div className="px-4 pb-4 text-caption text-ink-7">Nenhuma OS para este veículo ainda.</div>
              )}
            </div>
          )
        })}
        {cliente.veiculos.length === 0 && !showForm && (
          <EmptyState inline icon={EmptyIcon.truck} title="Nenhum veículo" />
        )}

        {showForm && (
          <NewVeiculoForm
            clienteId={cliente.id}
            onCancel={() => setShowForm(false)}
            onSaved={(v) => {
              onAdded(v)
              setShowForm(false)
            }}
          />
        )}
      </div>
    </SettingsCard>
  )
}

function VeiculoHistorico({ osList }: { osList: OrdemServico[] }) {
  const STATUS_LABEL: Record<string, string> = {
    rascunho: 'Rascunho',
    aguardando_aprovacao: 'Aguardando',
    aprovada: 'Aprovada',
    em_andamento: 'Em andamento',
    concluida: 'Concluída',
    pago: 'Pago',
    cancelada: 'Cancelada',
  }
  const fmtDate = (iso: string) =>
    fmtDateBR(iso, 'short')

  // Compute warranty-active items: garantia_meses set + criado_em + months > now
  const now = Date.now()
  const warrantyActive = osList
    .flatMap((o) =>
      o.itens
        .filter((it) => it.garantia_meses)
        .map((it) => {
          const validUntil = new Date(o.criado_em)
          validUntil.setMonth(validUntil.getMonth() + (it.garantia_meses ?? 0))
          return { os: o.numero, descricao: it.descricao, validUntil }
        }),
    )
    .filter((w) => w.validUntil.getTime() > now)
    .slice(0, 3)

  return (
    <div className="px-4 pb-4 pt-1 space-y-3">
      {warrantyActive.length > 0 && (
        <div className="rounded-mk-md bg-green-soft border border-green/20 px-3 py-2">
          <p className="text-meta font-semibold uppercase tracking-widest text-green-deep mb-1.5">
            Garantia ativa
          </p>
          <div className="space-y-1">
            {warrantyActive.map((w, i) => (
              <p key={i} className="text-caption text-green-deep">
                {w.descricao} (OS {w.os}) — até {fmtDateBR(w.validUntil, 'medium')}
              </p>
            ))}
          </div>
        </div>
      )}
      <p className="text-meta font-semibold uppercase tracking-widest text-ink-7">Histórico</p>
      <div className="space-y-2">
        {osList.map((o) => (
          <Link
            key={o.id}
            href={`/os/${o.id}`}
            className="block bg-surface border border-line-soft rounded-mk-md p-3 hover:border-line transition-colors"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-micro font-semibold text-ink-9">{o.numero}</span>
              <span className="text-micro text-ink-7">{fmtDate(o.criado_em)}</span>
            </div>
            <p className="text-caption text-ink-12 mt-1 truncate">
              {o.descricao_estruturada ?? <span className="italic text-ink-7">Sem descrição</span>}
            </p>
            <div className="flex items-center justify-between mt-1.5">
              <span className="text-micro text-ink-7">{STATUS_LABEL[o.status] ?? o.status}</span>
              <span className="font-mono text-caption font-semibold text-ink-12">
                {fmtBRshort(Number(o.total))}
              </span>
            </div>
          </Link>
        ))}
      </div>
    </div>
  )
}

function NewVeiculoForm({
  clienteId,
  onCancel,
  onSaved,
}: {
  clienteId: string
  onCancel: () => void
  onSaved: (v: { id: string; placa: string; marca: string; modelo: string; ano: number }) => void
}) {
  const [placa, setPlaca] = useState('')
  const [marca, setMarca] = useState('')
  const [modelo, setModelo] = useState('')
  const [ano, setAno] = useState(new Date().getFullYear())
  const [cor, setCor] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    setError(null)
    try {
      const v = await criarVeiculo({
        cliente_id: clienteId,
        placa: placa.trim(),
        marca: marca.trim(),
        modelo: modelo.trim(),
        ano,
        cor: cor.trim() || null,
      })
      onSaved(v)
    } catch (err) {
      setError(String(err).replace(/^.*:\s*/, ''))
    } finally {
      setSaving(false)
    }
  }

  return (
    <form
      onSubmit={submit}
      className="bg-surface-2 border border-line rounded-mk-md p-4 space-y-3"
    >
      <p className="text-micro font-semibold text-ink-7 uppercase tracking-widest">Novo veículo</p>
      <FieldGrid cols={2}>
        <FormField label="Placa">
          <input
            value={placa}
            onChange={(e) => setPlaca(e.target.value)}
            placeholder="ABC-1234"
            className="input font-mono uppercase tracking-wider"
            required
            autoComplete="off"
            autoCapitalize="characters"
            aria-label="Placa do veículo"
          />
        </FormField>
        <FormField label="Ano">
          <input
            value={ano}
            onChange={(e) => setAno(Number(e.target.value) || ano)}
            type="number"
            min="1950"
            max="2030"
            placeholder="Ano"
            className="input"
            required
          />
        </FormField>
        <FormField label="Marca">
          <input
            value={marca}
            onChange={(e) => setMarca(e.target.value)}
            placeholder="Marca"
            className="input"
            required
          />
        </FormField>
        <FormField label="Modelo">
          <input
            value={modelo}
            onChange={(e) => setModelo(e.target.value)}
            placeholder="Modelo"
            className="input"
            required
          />
        </FormField>
      </FieldGrid>
      <FormField label="Cor" optional>
        <input
          value={cor}
          onChange={(e) => setCor(e.target.value)}
          placeholder="Cor (opcional)"
          className="input"
        />
      </FormField>
      {error && <FormAlert tone="error">{error}</FormAlert>}
      <div className="flex gap-2 justify-end">
        <Button type="button" variant="ghost" onClick={onCancel}>
          Cancelar
        </Button>
        <Button type="submit" variant="primary" loading={saving}>
          {saving ? 'Salvando…' : 'Salvar'}
        </Button>
      </div>
    </form>
  )
}
