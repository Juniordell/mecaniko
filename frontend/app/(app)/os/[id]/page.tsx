'use client'

import { useEffect, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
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
import { StatusBadge, fmtDateBR } from '@/components/primitives/Design'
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

const fmtBRL = (v: number | string) =>
  new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(Number(v))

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

export default function OSDetailPage() {
  const params = useParams()
  const id = params.id as string
  const router = useRouter()
  const toast = useToast()
  const confirm = useConfirm()

  const [os, setOS] = useState<OrdemServico | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [sending, setSending] = useState(false)
  const [sendError, setSendError] = useState<string | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)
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
    setActionError(null)
    try {
      await fn()
      if (successMsg) toast.success(successMsg)
      fetchOS()
    } catch {
      setActionError(`Falha ao ${label}. Tente novamente.`)
    }
  }

  const handleAddItem = async () => {
    if (!newItem.descricao.trim()) { setItemError('Informe a descrição do item.'); return }
    const valor = parseFloat(newItem.valor_unitario)
    if (!newItem.valor_unitario || isNaN(valor) || valor < 0) { setItemError('Valor unitário inválido.'); return }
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
    const valor = parseFloat(editingItem.valor_unitario)
    if (isNaN(valor) || valor < 0) { setItemError('Valor unitário inválido.'); return }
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
        <p className="text-caption text-red" role="alert" aria-live="polite">Erro: {error}</p>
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
    >
      <div className="flex items-center gap-2 text-body mb-4">
        <button
          type="button"
          onClick={() => router.back()}
          className="text-ink-7 hover:text-ink-12 transition-colors flex items-center gap-1.5"
        >
          <svg width="14" height="14" viewBox="0 0 16 16" fill="none">
            <path d="M10 3L5 8L10 13" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          Ordens
        </button>
        <span className="text-line">/</span>
        <span className="font-mono font-semibold text-ink-12">{os.numero}</span>
      </div>

      {/* Two-column operational workspace on desktop; single column on mobile */}
      <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_360px] lg:gap-5 lg:items-start">
        {/* LEFT — vehicle, history, financials, items, parts, media */}
        <div className="space-y-4 min-w-0">

          {/* Vehicle / Client / Mechanic */}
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

          {/* Vehicle history — only when there are prior OS for this placa */}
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
                        {fmtBRL(Number(h.total))}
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

          {/* Financial summary */}
          <div className="grid grid-cols-3 gap-3">
            {[
              { label: 'Peças', value: fmtBRL(totalPecas) },
              { label: 'Mão de obra', value: fmtBRL(totalMaoObra) },
              { label: 'Total', value: fmtBRL(Number(os.total)), bold: true },
            ].map(({ label, value, bold }) => (
              <div key={label} className="bg-surface border border-line rounded-mk-lg p-3.5 text-center">
                <p className="text-meta font-semibold text-ink-7 uppercase mb-1.5">{label}</p>
                <p className={`font-mono text-ink-12 leading-tight ${bold ? 'font-bold text-lead' : 'font-semibold text-body'}`}>
                  {value}
                </p>
              </div>
            ))}
          </div>

          {/* Desconto */}
          {editable && (
            <DescontoCard
              osId={id}
              desconto={Number(os.desconto)}
              onSaved={fetchOS}
            />
          )}
          {!editable && Number(os.desconto) > 0 && (
            <div className="bg-surface border border-line rounded-mk-lg p-3.5 flex items-center justify-between">
              <span className="text-caption text-ink-7 uppercase font-semibold">Desconto</span>
              <span className="font-mono font-semibold text-orange">− {fmtBRL(Number(os.desconto))}</span>
            </div>
          )}

          {/* Items */}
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
                    setEditingItem(i)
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

            {/* Add item form */}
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

            {/* Edit item form */}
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

            {/* Add item CTA */}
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

          {/* Parts search */}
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

          {/* Media */}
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

          {/* Lembretes */}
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
        </div>

        {/* RIGHT — sticky action rail (single current primary action) */}
        <div className="mt-4 lg:mt-0">
          <ActionPanel>
            <Card>
              <div className="p-4 space-y-3">
                {(sendError || actionError) && (
                  <p className="text-body text-red" role="alert" aria-live="polite">{sendError || actionError}</p>
                )}

                {os.status === 'rascunho' && (
                  <button
                    onClick={handleSendAprovacao}
                    disabled={sending}
                    className="w-full h-control-touch bg-ink-11 text-white text-section font-semibold rounded-mk-lg hover:bg-ink-12 transition-colors disabled:opacity-50"
                  >
                    {sending ? 'Enviando…' : 'Enviar para aprovação'}
                  </button>
                )}
                {os.status === 'aprovada' && (
                  <button
                    onClick={() => handleAction(() => iniciarOS(id), 'iniciar OS', 'OS iniciada')}
                    className="w-full h-control-touch bg-blue text-white text-section font-semibold rounded-mk-lg hover:bg-blue-deep transition-colors"
                  >
                    Iniciar OS
                  </button>
                )}
                {os.status === 'em_andamento' && (
                  <button
                    onClick={() => handleAction(() => concluirOS(id), 'concluir OS', 'OS concluída')}
                    className="w-full h-control-touch bg-green text-white text-section font-semibold rounded-mk-lg hover:bg-green-deep transition-colors"
                  >
                    Concluir OS
                  </button>
                )}
                {os.status === 'concluida' && (
                  <div className="flex gap-2">
                    <button
                      onClick={() => handleAction(() => pagarOS(id), 'registrar pagamento', 'Pagamento registrado')}
                      className="flex-1 h-control-touch bg-ink-11 text-white text-body font-semibold rounded-mk-lg hover:bg-ink-12 transition-colors"
                    >
                      Registrar pagamento
                    </button>
                    <button
                      onClick={async () => {
                        try {
                          const data = await getPixOS(id)
                          setPix(data)
                          setPixOpen(true)
                        } catch {
                          setActionError('Erro ao gerar Pix. Verifique a chave Pix nas configurações.')
                        }
                      }}
                      className="flex-1 h-control-touch border border-line bg-surface text-ink-12 text-body font-medium rounded-mk-lg hover:border-ink-12 transition-colors"
                    >
                      Gerar Pix
                    </button>
                  </div>
                )}
                {os.status === 'pago' && (
                  <div className="rounded-mk-lg bg-green-soft border border-green/20 p-4 flex items-center gap-3">
                    <div className="w-8 h-control rounded-full bg-green/15 flex items-center justify-center text-green font-bold shrink-0">
                      ✓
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
                  <button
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
                    className="w-full h-control-lg text-caption font-medium text-ink-7 hover:text-red border border-line bg-surface rounded-mk-md hover:border-red transition-colors"
                  >
                    Cancelar OS
                  </button>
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
        <button
          onClick={() => dl('orc')}
          disabled={!hasItems || busy !== null}
          title={!hasItems ? 'Adicione pelo menos um item para gerar o orçamento' : ''}
          className="h-control-lg px-3.5 text-caption font-medium border border-line bg-surface text-ink-12 rounded-mk-md hover:border-ink-12 transition-colors disabled:opacity-50 disabled:cursor-not-allowed inline-flex items-center gap-1.5"
        >
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
            <polyline points="14 2 14 8 20 8" />
          </svg>
          {busy === 'orc' ? 'Gerando…' : 'Baixar orçamento (PDF)'}
        </button>
        {os.status === 'pago' && (
          <button
            onClick={() => dl('rec')}
            disabled={busy !== null}
            className="h-control-lg px-3.5 text-caption font-medium border border-line bg-surface text-ink-12 rounded-mk-md hover:border-ink-12 transition-colors disabled:opacity-50 inline-flex items-center gap-1.5"
          >
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="20 6 9 17 4 12" />
            </svg>
            {busy === 'rec' ? 'Gerando…' : 'Baixar recibo (PDF)'}
          </button>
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
  const [value, setValue] = useState(desconto > 0 ? desconto.toFixed(2) : '')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const save = async () => {
    const n = parseFloat(value || '0')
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
          <span className="font-mono font-semibold text-orange">− R$ {desconto.toFixed(2).replace('.', ',')}</span>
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
        <input
          type="number"
          min="0"
          step="0.01"
          autoFocus
          placeholder="0,00"
          className="input w-32"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && save()}
        />
        <button
          onClick={save}
          disabled={saving}
          className="h-control-lg px-4 bg-ink-11 text-white text-caption font-semibold rounded-mk-md hover:bg-ink-12 transition-colors disabled:opacity-50"
        >
          {saving ? 'Salvando…' : 'Salvar'}
        </button>
        <button
          onClick={() => { setEditing(false); setValue(desconto > 0 ? desconto.toFixed(2) : ''); setError(null) }}
          className="h-control-lg px-3 text-caption text-ink-7 hover:text-ink-12"
        >
          Cancelar
        </button>
      </div>
      {error && <p className="text-caption text-red" role="alert" aria-live="polite">{error}</p>}
    </div>
  )
}
