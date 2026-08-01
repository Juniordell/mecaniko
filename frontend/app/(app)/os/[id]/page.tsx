'use client'

import { useEffect, useState } from 'react'
import { useParams } from 'next/navigation'
import Link from 'next/link'
import {
  enviarAprovacao,
  addItem,
  updateItem,
  deleteItem,
  iniciarOS,
  concluirOS,
  pagarOS,
  cancelarOS,
  atualizarDesconto,
  downloadOrcamentoPdf,
  downloadReciboPdf,
  getPixOS,
  getOS,
  getLembretes,
  cancelLembrete,
  getVeiculoByPlaca,
  type VeiculoHistorico,
} from '@/lib/api'
import { mutateOSList, mutateDashboard } from '@/lib/cache'
import { StatusBadge, fmtBR, fmtDateBR } from '@/components/primitives/Design'
import { Icon } from '@/components/primitives/Icon'
import { Button } from '@/components/primitives/Button'
import { MoneyInput, moneyToMasked } from '@/components/primitives/MaskedInputs'
import { parseBRMoney } from '@/components/primitives/Design'
import { Tabs, TabPanel } from '@/components/primitives/Tabs'
import { FotoUpload } from '@/components/os/FotoUpload'
import { VozUpload } from '@/components/os/VozUpload'
import { ItemRow } from '@/components/os/ItemRow'
import { LineItemEditor } from '@/components/os/LineItemEditor'
import { PixModal } from '@/components/os/PixModal'
import { LembreteList } from '@/components/os/LembreteList'
import { CotacaoPanel } from '@/components/os/CotacaoPanel'
import { MecanicoSelect } from '@/components/os/MecanicoSelect'
import { SkeletonOSDetail } from '@/components/primitives/Skeleton'
import { ActionPanel, PageShell } from '@/components/primitives/Layout'
import { EmptyState, EmptyIcon } from '@/components/primitives/EmptyState'
import { FormAlert } from '@/components/primitives/Form'
import { useToast } from '@/components/primitives/Toast'
import { useConfirm } from '@/components/primitives/Confirm'
import type { OrdemServico, ItemOS, PixResponse, LembreteResponse } from '@/lib/types'

/* Local layout helpers. Now composed from the design-system `.card`
   class (tokenized radius + shadow) instead of the old bespoke fork. */
function Card({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return <div className={`card overflow-hidden ${className}`.trim()}>{children}</div>
}

function CardHeader({ title, right }: { title: string; right?: React.ReactNode }) {
  return (
    <div className="px-4 py-3 border-b border-line-soft flex items-center justify-between">
      <h2 className="text-meta font-semibold text-ink-7 uppercase">{title}</h2>
      {right}
    </div>
  )
}

type OSTab = 'orcamento' | 'pecas' | 'midia' | 'historico'

export default function OSDetailPage() {
  const params = useParams()
  const id = params.id as string
  const toast = useToast()
  const confirm = useConfirm()

  const [os, setOS] = useState<OrdemServico | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [tab, setTab] = useState<OSTab>('orcamento')
  const [sending, setSending] = useState(false)
  const [sendError, setSendError] = useState<string | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)
  const [actionBusy, setActionBusy] = useState(false)
  const [pixBusy, setPixBusy] = useState(false)
  const [pix, setPix] = useState<PixResponse | null>(null)
  const [pixOpen, setPixOpen] = useState(false)
  const [lembretes, setLembretes] = useState<LembreteResponse[]>([])
  const [veiculoHist, setVeiculoHist] = useState<VeiculoHistorico | null>(null)
  const [veiculoHistError, setVeiculoHistError] = useState<string | null>(null)
  const [newItem, setNewItem] = useState({
    descricao: '',
    tipo: 'mao_obra' as 'mao_obra' | 'peca',
    quantidade: '1',
    valor_unitario: '',
    garantia_meses: '',
  })
  const [editingItem, setEditingItem] = useState<ItemOS | null>(null)
  const [itemError, setItemError] = useState<string | null>(null)
  const [showAddForm, setShowAddForm] = useState(false)

  const fetchOS = async () => {
    try {
      setOS(await getOS(id))
      // Any state change here also affects the cached OS list (status,
      // totals, items) — invalidate so /os, sidebar counts, /notas pick up.
      // Dashboard pipeline R$ changes too when an OS moves between buckets.
      void mutateOSList()
      void mutateDashboard()
    } catch (err) {
      setError(String(err))
    }
  }
  const fetchLembretes = async () => {
    try {
      setLembretes(await getLembretes(id))
    } catch {
      toast.error('Não foi possível carregar os lembretes')
    }
  }

  useEffect(() => {
    setLoading(true)
    Promise.all([fetchOS(), fetchLembretes()]).finally(() => setLoading(false))
  }, [id])

  // Vehicle history — fired once the OS has loaded and has a placa.
  // Best-effort: failure just skips the panel (the rest of the page
  // still works). Filters the current OS out of `historico` so this
  // very OS doesn't show up in its own history list.
  useEffect(() => {
    if (!os?.veiculo_placa) {
      setVeiculoHist(null)
      setVeiculoHistError(null)
      return
    }
    let cancelled = false
    setVeiculoHistError(null)
    getVeiculoByPlaca(os.veiculo_placa)
      .then((v) => {
        if (cancelled || !v) return
        setVeiculoHist({
          ...v,
          historico: v.historico.filter((h) => h.id !== os.id),
        })
      })
      .catch((err) => {
        if (cancelled) return
        setVeiculoHistError(
          err instanceof Error ? err.message : 'Não foi possível carregar o histórico do veículo.',
        )
      })
    return () => { cancelled = true }
  }, [os?.id, os?.veiculo_placa])

  const handleSendAprovacao = async () => {
    setSending(true)
    setSendError(null)
    try {
      const result = await enviarAprovacao(id)
      const expiry = fmtDateBR(result.expira_em, 'medium')
      toast.success('Aprovação enviada por WhatsApp', `Link expira em ${expiry}`)
      fetchOS()
    } catch (err) {
      const msg = String(err)
      if (msg.includes('422') || msg.includes('sem itens')) {
        setSendError('Adicione pelo menos um item antes de enviar para aprovação.')
      } else {
        setSendError('Falha ao enviar. Tente novamente.')
      }
    } finally {
      setSending(false)
    }
  }

  const handleAction = async (
    fn: () => Promise<unknown>,
    label: string,
    successMsg?: string,
  ) => {
    if (actionBusy) return
    setActionError(null)
    setActionBusy(true)
    try {
      await fn()
      if (successMsg) toast.success(successMsg)
      await fetchOS()
    } catch {
      setActionError(`Falha ao ${label}. Tente novamente.`)
    } finally {
      setActionBusy(false)
    }
  }

  const handleAddItem = async () => {
    if (!newItem.descricao.trim()) { setItemError('Informe a descrição do item.'); return }
    const valor = parseBRMoney(newItem.valor_unitario)
    if (!newItem.valor_unitario || !Number.isFinite(valor) || valor < 0) { setItemError('Valor unitário inválido.'); return }
    setItemError(null)
    try {
      const garantia = newItem.tipo === 'peca' && newItem.garantia_meses
        ? Number(newItem.garantia_meses) || null
        : null
      await addItem(id, {
        descricao: newItem.descricao.trim(),
        tipo: newItem.tipo,
        quantidade: Number(newItem.quantidade) || 1,
        valor_unitario: valor,
        garantia_meses: garantia,
      })
      setNewItem({ descricao: '', tipo: 'mao_obra', quantidade: '1', valor_unitario: '', garantia_meses: '' })
      setShowAddForm(false)
      fetchOS()
    } catch (err) {
      setItemError(`Erro ao adicionar item: ${String(err)}`)
    }
  }

  const handleUpdateItem = async () => {
    if (!editingItem) return
    if (!editingItem.descricao.trim()) { setItemError('Descrição não pode ser vazia.'); return }
    const valor = parseBRMoney(editingItem.valor_unitario)
    if (!Number.isFinite(valor) || valor < 0) { setItemError('Valor unitário inválido.'); return }
    setItemError(null)
    try {
      await updateItem(id, editingItem.id, {
        descricao: editingItem.descricao.trim(),
        tipo: editingItem.tipo,
        quantidade: Number(editingItem.quantidade) || 1,
        valor_unitario: valor,
        garantia_meses: editingItem.tipo === 'peca' ? editingItem.garantia_meses : null,
      })
      setEditingItem(null)
      fetchOS()
    } catch (err) {
      setItemError(`Erro ao salvar item: ${String(err)}`)
    }
  }

  const handleDeleteItem = async (itemId: string) => {
    const ok = await confirm({
      title: 'Remover item',
      message: 'Remover este item do orçamento? O total será recalculado.',
      confirmLabel: 'Remover',
      cancelLabel: 'Manter',
      variant: 'danger',
    })
    if (!ok) return
    setItemError(null)
    try {
      await deleteItem(id, itemId)
      fetchOS()
    } catch (err) {
      setItemError(`Erro ao excluir item: ${String(err)}`)
    }
  }

  if (loading) {
    return <SkeletonOSDetail />
  }
  if (error) {
    return (
      <PageShell title="Ordem de serviço" subtitle="Não foi possível carregar">
        <FormAlert tone="danger">Não foi possível carregar esta OS. Recarregue a página.</FormAlert>
      </PageShell>
    )
  }
  if (!os) return null

  const editable = os.status === 'rascunho' || os.status === 'aprovada' || os.status === 'em_andamento'
  const totalPecas = Number(os.total_pecas ?? 0)
  const totalMaoObra = Number(os.total_mao_obra ?? 0)

  const vehicleLabel = [os.veiculo_marca, os.veiculo_modelo, os.veiculo_ano]
    .filter(Boolean)
    .join(' ')

  const histCount = (veiculoHist?.historico.length ?? 0) + lembretes.length

  // The single contextual next-action for the current status. Rendered in
  // the desktop rail AND (on phones) the sticky bottom bar — extracted so
  // advancing the OS is always one tap, never a scroll past the tabs.
  const primaryAction =
    os.status === 'rascunho' ? (
      <Button block size="lg" onClick={handleSendAprovacao} loading={sending}>
        {sending ? 'Enviando…' : 'Enviar para aprovação'}
      </Button>
    ) : os.status === 'aprovada' ? (
      <Button
        block
        size="lg"
        loading={actionBusy}
        onClick={() => handleAction(() => iniciarOS(id), 'iniciar OS', 'OS iniciada')}
      >
        Iniciar OS
      </Button>
    ) : os.status === 'em_andamento' ? (
      <Button
        block
        size="lg"
        loading={actionBusy}
        onClick={() => handleAction(() => concluirOS(id), 'concluir OS', 'OS concluída')}
      >
        Concluir OS
      </Button>
    ) : os.status === 'concluida' ? (
      <Button
        block
        size="lg"
        loading={actionBusy}
        onClick={() => handleAction(() => pagarOS(id), 'registrar pagamento', 'Pagamento registrado')}
      >
        Registrar pagamento
      </Button>
    ) : null

  const actionAlert = (sendError || actionError) && (
    <p className="text-body text-red" role="alert" aria-live="polite">
      {sendError || actionError}
    </p>
  )

  return (
    <PageShell
      title={`OS ${os.numero}`}
      subtitle={
        vehicleLabel
          ? `${vehicleLabel}${os.cliente_nome ? ` · ${os.cliente_nome}` : ''}`
          : os.cliente_nome ?? 'Detalhe da ordem de serviço'
      }
      actions={<StatusBadge status={os.status} />}
      className="pb-10"
      stickyAction={
        primaryAction ? (
          <div className="space-y-2">
            {actionAlert}
            {primaryAction}
          </div>
        ) : undefined
      }
    >
      <div className="flex items-center gap-2 text-body mb-4">
        <Link
          href="/os"
          className="text-ink-7 hover:text-ink-12 transition-colors flex items-center gap-1.5"
        >
          <Icon name="arrow-left" size={14} />
          Ordens de serviço
        </Link>
      </div>

      {/* Persistent identity header — vehicle, client, assigned mechanic.
          Always visible above the tabs so context never scrolls away. */}
      <Card>
        <div className="p-4">
          <div className="flex items-start gap-3 justify-between">
            <div className="min-w-0">
              {vehicleLabel ? (
                <p className="font-semibold text-lead text-ink-12 leading-snug">{vehicleLabel}</p>
              ) : null}
              {os.veiculo_placa && (
                <p className="font-mono text-caption font-medium text-ink-7 mt-0.5">
                  {os.veiculo_placa.replace(/(.{3})(.{4})/, '$1-$2')}
                </p>
              )}
              {(os.veiculo_cor || os.quilometragem !== null) && (
                <p className="text-caption text-ink-7 mt-0.5">
                  {os.veiculo_cor && <span>{os.veiculo_cor}</span>}
                  {os.veiculo_cor && os.quilometragem !== null && <span> · </span>}
                  {os.quilometragem !== null && os.quilometragem !== undefined && (
                    <span className="font-mono">{os.quilometragem.toLocaleString('pt-BR')} km</span>
                  )}
                </p>
              )}
              {os.cliente_nome && (
                <p className="text-body text-ink-9 mt-1.5">{os.cliente_nome}</p>
              )}
            </div>
            <div className="shrink-0">
              <MecanicoSelect
                osId={os.id}
                mecanicoId={os.mecanico_id ?? null}
                mecanicoNome={os.mecanico_nome ?? null}
                onAtribuir={fetchOS}
              />
            </div>
          </div>
          {os.descricao_estruturada && (
            <p className="text-body text-ink-9 mt-3 pt-3 border-t border-line-soft leading-relaxed">
              {os.descricao_estruturada}
            </p>
          )}
        </div>
      </Card>

      {/* Two-column operational workspace on desktop; single column on mobile */}
      <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_360px] lg:gap-5 lg:items-start mt-4">
        {/* LEFT — tabbed sections so the money (Orçamento) is never buried
            under parts-search or media. */}
        <div className="min-w-0">
          <Tabs
            aria-label="Seções da ordem de serviço"
            value={tab}
            onChange={setTab}
            items={[
              { value: 'orcamento', label: 'Orçamento' },
              { value: 'pecas', label: 'Peças' },
              { value: 'midia', label: 'Mídia' },
              { value: 'historico', label: 'Histórico', count: histCount || undefined },
            ]}
          >
            {/* ORÇAMENTO — financials, desconto, line items */}
            <TabPanel value="orcamento" className="space-y-4 pt-4">
              <div className="grid grid-cols-3 gap-3">
                {[
                  { label: 'Peças', value: fmtBR(totalPecas) },
                  { label: 'Mão de obra', value: fmtBR(totalMaoObra) },
                  { label: 'Total', value: fmtBR(Number(os.total)), bold: true },
                ].map(({ label, value, bold }) => (
                  <div key={label} className="bg-surface border border-line rounded-mk-lg p-3.5 text-center">
                    <p className="text-meta font-semibold text-ink-7 uppercase mb-1.5">{label}</p>
                    <p className={`font-mono text-ink-12 leading-tight ${bold ? 'font-bold text-lead' : 'font-semibold text-body'}`}>
                      {value}
                    </p>
                  </div>
                ))}
              </div>

              {editable && (
                <DescontoCard osId={id} desconto={Number(os.desconto)} onSaved={fetchOS} />
              )}
              {!editable && Number(os.desconto) > 0 && (
                <div className="bg-surface border border-line rounded-mk-lg p-3.5 flex items-center justify-between">
                  <span className="text-caption text-ink-7 uppercase font-semibold">Desconto</span>
                  <span className="font-mono font-semibold text-orange">− {fmtBR(Number(os.desconto))}</span>
                </div>
              )}

              <Card>
                <CardHeader
                  title="Itens do orçamento"
                  right={
                    <span className="text-micro text-ink-7">
                      {os.itens.length} {os.itens.length === 1 ? 'item' : 'itens'}
                    </span>
                  }
                />

                <div className="divide-y divide-line-soft">
                  {os.itens.map((item) => (
                    <ItemRow
                      key={item.id}
                      item={item}
                      editable={editable}
                      onEdit={(i) => {
                        setEditingItem({ ...i, valor_unitario: moneyToMasked(Number(i.valor_unitario)) })
                        setShowAddForm(false)
                        setItemError(null)
                      }}
                      onDelete={handleDeleteItem}
                    />
                  ))}
                  {os.itens.length === 0 && !showAddForm && !editingItem && (
                    <EmptyState
                      inline
                      icon={EmptyIcon.box}
                      title="Nenhum item adicionado"
                      description={
                        editable
                          ? 'Clique em + Adicionar item para começar o orçamento.'
                          : undefined
                      }
                    />
                  )}
                </div>

                {editable && showAddForm && !editingItem && (
                  <LineItemEditor
                    title="Nova linha"
                    descricao={newItem.descricao}
                    onDescricao={(v) => setNewItem({ ...newItem, descricao: v })}
                    descricaoPlaceholder="Descrição (ex: Troca de pastilha dianteira)"
                    tipo={newItem.tipo}
                    onTipo={(v) => setNewItem({ ...newItem, tipo: v })}
                    quantidade={newItem.quantidade}
                    onQuantidade={(v) => setNewItem({ ...newItem, quantidade: v })}
                    valorUnitario={newItem.valor_unitario}
                    onValorUnitario={(v) => setNewItem({ ...newItem, valor_unitario: v })}
                    garantiaMeses={newItem.garantia_meses}
                    onGarantiaMeses={(v) => setNewItem({ ...newItem, garantia_meses: v })}
                    error={itemError}
                    onCancel={() => { setShowAddForm(false); setItemError(null) }}
                    onSubmit={handleAddItem}
                    autoFocusDescricao
                    submitOnEnter
                  />
                )}

                {editingItem && (
                  <LineItemEditor
                    title="Editar item"
                    descricao={editingItem.descricao}
                    onDescricao={(v) => setEditingItem({ ...editingItem, descricao: v })}
                    tipo={editingItem.tipo}
                    onTipo={(v) => setEditingItem({ ...editingItem, tipo: v })}
                    quantidade={editingItem.quantidade}
                    onQuantidade={(v) => setEditingItem({ ...editingItem, quantidade: v })}
                    valorUnitario={editingItem.valor_unitario}
                    onValorUnitario={(v) => setEditingItem({ ...editingItem, valor_unitario: v })}
                    garantiaMeses={editingItem.garantia_meses != null ? String(editingItem.garantia_meses) : ''}
                    onGarantiaMeses={(v) =>
                      setEditingItem({
                        ...editingItem,
                        garantia_meses: v ? Number(v) : null,
                      })
                    }
                    error={itemError}
                    onCancel={() => { setEditingItem(null); setItemError(null) }}
                    onSubmit={handleUpdateItem}
                    autoFocusDescricao
                  />
                )}

                {editable && !showAddForm && !editingItem && (
                  <div className="px-4 py-3 border-t border-line-soft">
                    <button
                      onClick={() => setShowAddForm(true)}
                      className="text-body font-medium text-blue hover:text-blue-deep transition-colors"
                    >
                      + Adicionar item
                    </button>
                  </div>
                )}
              </Card>
            </TabPanel>

            {/* PEÇAS — supplier quote / parts search */}
            <TabPanel value="pecas" className="pt-4">
              <Card>
                <CardHeader title="Buscar peça" />
                <div className="p-4">
                  <CotacaoPanel
                    osId={os.id}
                    onAdicionarItem={({ tipo, descricao, quantidade, valor_unitario }) => {
                      addItem(os.id, {
                        tipo,
                        descricao,
                        quantidade,
                        valor_unitario: parseFloat(valor_unitario),
                      })
                        .then(fetchOS)
                        .catch((err) => setItemError(`Erro ao adicionar peça: ${String(err)}`))
                    }}
                  />
                </div>
              </Card>
            </TabPanel>

            {/* MÍDIA — photos + voice */}
            <TabPanel value="midia" className="pt-4">
              <Card>
                <CardHeader title="Fotos e mídia" />
                <div className="p-4 space-y-4">
                  <div>
                    <p className="text-meta font-semibold text-ink-7 uppercase mb-2.5">Fotos</p>
                    <FotoUpload osId={id} fotos={os.fotos} onUploaded={fetchOS} />
                  </div>
                  <div className="pt-3 border-t border-line-soft">
                    <p className="text-meta font-semibold text-ink-7 uppercase mb-2.5">Áudio de voz</p>
                    <VozUpload osId={id} onProcessing={fetchOS} />
                  </div>
                </div>
              </Card>
            </TabPanel>

            {/* HISTÓRICO — prior OS for this vehicle + revision reminders */}
            <TabPanel value="historico" className="space-y-4 pt-4">
              {veiculoHist && veiculoHist.historico.length > 0 && (
                <Card>
                  <CardHeader
                    title="Histórico do veículo"
                    right={
                      <span className="text-caption text-ink-7">
                        {veiculoHist.historico.length}{' '}
                        {veiculoHist.historico.length === 1 ? 'OS anterior' : 'OS anteriores'}
                      </span>
                    }
                  />
                  <div className="divide-y divide-line-soft">
                    {veiculoHist.historico.slice(0, 5).map((h) => (
                      <Link
                        key={h.id}
                        href={`/os/${h.id}`}
                        className="flex items-center justify-between gap-3 p-3 hover:bg-surface-2 transition-colors"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="font-mono text-caption font-semibold text-ink-9 shrink-0">
                            {h.numero}
                          </span>
                          <StatusBadge status={h.status as OrdemServico['status']} />
                          <span className="text-caption text-ink-9 truncate">
                            {h.descricao_estruturada ?? h.tipo_servico?.replace(/_/g, ' ') ?? '—'}
                          </span>
                        </div>
                        <div className="flex items-center gap-3 shrink-0">
                          <span className="num text-caption text-ink-7">
                            {fmtDateBR(h.criado_em, 'short')}
                          </span>
                          <span className="num text-caption font-semibold text-ink-12">
                            {fmtBR(Number(h.total))}
                          </span>
                        </div>
                      </Link>
                    ))}
                  </div>
                </Card>
              )}
              {veiculoHistError && (
                <FormAlert tone="info">
                  Histórico do veículo indisponível agora. A OS continua carregada.
                </FormAlert>
              )}

              {lembretes.length > 0 && (
                <Card>
                  <CardHeader title="Lembretes de revisão" />
                  <div className="p-4">
                    <LembreteList
                      lembretes={lembretes}
                      onCancel={async (lembreteId) => {
                        await cancelLembrete(lembreteId)
                        toast.success('Lembrete cancelado')
                        fetchLembretes()
                      }}
                    />
                  </div>
                </Card>
              )}

              {(!veiculoHist || veiculoHist.historico.length === 0) &&
                !veiculoHistError &&
                lembretes.length === 0 && (
                  <EmptyState
                    inline
                    icon={EmptyIcon.calendar}
                    title="Sem histórico ainda"
                    description="OS anteriores deste veículo e lembretes de revisão aparecem aqui."
                  />
                )}
            </TabPanel>
          </Tabs>
        </div>

        {/* RIGHT — action rail. On desktop it's a sticky side rail; on
            mobile/tablet it stacks below the tabs. The primary action is
            hidden on phones (the sticky bottom bar carries it) to avoid
            showing the same CTA twice. */}
        <div className="mt-4 lg:mt-0">
          <ActionPanel>
            <Card>
              <div className="p-4 space-y-3">
                {actionAlert}

                {primaryAction && <div className="hidden md:block">{primaryAction}</div>}

                {os.status === 'concluida' && (
                  <Button
                    block
                    variant="ghost"
                    size="lg"
                    loading={pixBusy}
                    onClick={async () => {
                      if (pixBusy) return
                      setPixBusy(true)
                      setActionError(null)
                      try {
                        const data = await getPixOS(id)
                        setPix(data)
                        setPixOpen(true)
                      } catch {
                        setActionError('Erro ao gerar Pix. Verifique a chave Pix nas configurações.')
                      } finally {
                        setPixBusy(false)
                      }
                    }}
                  >
                    Gerar Pix
                  </Button>
                )}
                {os.status === 'pago' && (
                  <div className="rounded-mk-lg bg-green-soft border border-green/20 p-4 flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-green/15 flex items-center justify-center text-green shrink-0">
                      <Icon name="check" size={16} />
                    </div>
                    <div>
                      <p className="text-section font-semibold text-green">Pagamento confirmado</p>
                      {os.nfse_numero && (
                        <p className="text-caption text-ink-9 mt-0.5">NFS-e: {os.nfse_numero}</p>
                      )}
                    </div>
                  </div>
                )}
                {os.status === 'aguardando_aprovacao' && (
                  <div className="rounded-mk-lg bg-accent-soft border border-accent/30 p-4">
                    <p className="text-body font-semibold text-accent-deep">
                      Aguardando aprovação do cliente
                    </p>
                    {os.token_expira_em && (
                      <p className="text-caption text-accent-deep/80 mt-1">
                        Link expira em {fmtDateBR(os.token_expira_em, 'medium')}
                      </p>
                    )}
                  </div>
                )}

                {os.status !== 'pago' && os.status !== 'cancelada' && (
                  <Button
                    block
                    variant="danger-quiet"
                    onClick={async () => {
                      const subject = os.status === 'rascunho' ? 'esta OS' : `a OS ${os.numero}`
                      const ok = await confirm({
                        title: 'Cancelar OS',
                        message: `Cancelar ${subject}? O status muda para "cancelada" e essa ação não pode ser desfeita.`,
                        confirmLabel: 'Cancelar OS',
                        cancelLabel: 'Voltar',
                        variant: 'danger',
                      })
                      if (!ok) return
                      try {
                        await cancelarOS(id)
                        toast.success('OS cancelada')
                        fetchOS()
                      } catch (err) {
                        setActionError(`Falha ao cancelar OS: ${String(err)}`)
                      }
                    }}
                  >
                    Cancelar OS
                  </Button>
                )}

                {os.status === 'cancelada' && (
                  <div className="rounded-mk-lg bg-surface-2 border border-line p-4 text-center">
                    <p className="text-body font-semibold text-ink-7">OS cancelada</p>
                  </div>
                )}

                <DocumentosRow os={os} />
              </div>
            </Card>
          </ActionPanel>
        </div>
      </div>

      <PixModal open={pixOpen} onClose={() => setPixOpen(false)} pix={pix} />
    </PageShell>
  )
}

function DocumentosRow({ os }: { os: OrdemServico }) {
  const [busy, setBusy] = useState<'orc' | 'rec' | null>(null)
  const [error, setError] = useState<string | null>(null)
  const hasItems = os.itens.length > 0

  const dl = async (kind: 'orc' | 'rec') => {
    setBusy(kind)
    setError(null)
    try {
      if (kind === 'orc') await downloadOrcamentoPdf(os.id, os.numero)
      else await downloadReciboPdf(os.id, os.numero)
    } catch (err) {
      setError(`Falha ao baixar PDF: ${String(err).replace(/^.*:\s*/, '')}`)
    } finally {
      setBusy(null)
    }
  }

  return (
    <div className="pt-3 border-t border-line-soft space-y-2">
      <p className="text-meta font-semibold text-ink-7 uppercase">Documentos</p>
      <div className="flex gap-2 flex-wrap">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => dl('orc')}
          disabled={!hasItems || busy !== null}
          loading={busy === 'orc'}
          title={!hasItems ? 'Adicione pelo menos um item para gerar o orçamento' : ''}
          iconLeft={<Icon name="file" size={14} />}
        >
          {busy === 'orc' ? 'Gerando…' : 'Baixar orçamento (PDF)'}
        </Button>
        {os.status === 'pago' && (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => dl('rec')}
            disabled={busy !== null}
            loading={busy === 'rec'}
            iconLeft={<Icon name="check" size={14} />}
          >
            {busy === 'rec' ? 'Gerando…' : 'Baixar recibo (PDF)'}
          </Button>
        )}
      </div>
      {error && <p className="text-caption text-red" role="alert" aria-live="polite">{error}</p>}
    </div>
  )
}

function DescontoCard({
  osId,
  desconto,
  onSaved,
}: {
  osId: string
  desconto: number
  onSaved: () => void
}) {
  const [editing, setEditing] = useState(false)
  const [value, setValue] = useState(moneyToMasked(desconto))
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const save = async () => {
    const n = parseBRMoney(value || '0')
    if (!Number.isFinite(n) || n < 0) {
      setError('Valor inválido')
      return
    }
    setSaving(true)
    setError(null)
    try {
      await atualizarDesconto(osId, n)
      setEditing(false)
      onSaved()
    } catch (err) {
      setError(`Falha ao salvar: ${String(err)}`)
    } finally {
      setSaving(false)
    }
  }

  if (!editing && desconto === 0) {
    return (
      <button
        onClick={() => setEditing(true)}
        className="text-body font-medium text-blue hover:text-blue-deep transition-colors"
      >
        + Aplicar desconto
      </button>
    )
  }

  if (!editing) {
    return (
      <div className="bg-surface border border-line rounded-mk-lg p-3.5 flex items-center justify-between">
        <span className="text-caption text-ink-7 uppercase font-semibold">Desconto</span>
        <div className="flex items-center gap-3">
          <span className="font-mono font-semibold text-orange">− {fmtBR(desconto)}</span>
          <button
            onClick={() => setEditing(true)}
            className="text-caption text-ink-7 hover:text-ink-12 transition-colors"
          >
            Editar
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="bg-surface-2 border border-line rounded-mk-lg p-4 space-y-2">
      <p className="text-meta font-semibold text-ink-7 uppercase">Desconto</p>
      <div className="flex gap-2">
        <MoneyInput
          autoFocus
          aria-label="Valor do desconto"
          className="w-32"
          value={value}
          onChange={setValue}
          onKeyDown={(e) => e.key === 'Enter' && save()}
        />
        <Button size="lg" onClick={save} loading={saving}>
          {saving ? 'Salvando…' : 'Salvar'}
        </Button>
        <Button
          variant="quiet"
          size="lg"
          onClick={() => { setEditing(false); setValue(moneyToMasked(desconto)); setError(null) }}
        >
          Cancelar
        </Button>
      </div>
      {error && <p className="text-caption text-red" role="alert" aria-live="polite">{error}</p>}
    </div>
  )
}
