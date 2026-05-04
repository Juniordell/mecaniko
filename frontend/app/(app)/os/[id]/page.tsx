'use client'

import { useEffect, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import {
  enviarAprovacao,
  addItem,
  updateItem,
  deleteItem,
  iniciarOS,
  concluirOS,
  pagarOS,
  getPixOS,
  getOS,
  getLembretes,
  cancelLembrete,
} from '@/lib/api'
import { StatusBadge } from '@/components/os/StatusBadge'
import { FotoUpload } from '@/components/os/FotoUpload'
import { VozUpload } from '@/components/os/VozUpload'
import { ItemRow } from '@/components/os/ItemRow'
import { PixModal } from '@/components/os/PixModal'
import { LembreteList } from '@/components/os/LembreteList'
import { CotacaoPanel } from '@/components/os/CotacaoPanel'
import { MecanicoSelect } from '@/components/os/MecanicoSelect'
import { Spinner } from '@/components/primitives/Spinner'
import type { OrdemServico, ItemOS, PixResponse, LembreteResponse } from '@/lib/types'

const inputCls = 'h-[38px] px-3 bg-surface border border-line rounded-md text-sm text-gunmetal placeholder:text-faint focus:outline-none focus:border-gunmetal focus:ring-[3px] focus:ring-gunmetal/6 transition-all w-full'

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section>
      <h2 className="text-[11px] font-semibold text-mute uppercase tracking-wider mb-3">{title}</h2>
      {children}
    </section>
  )
}

export default function OSDetailPage() {
  const params = useParams()
  const id = params.id as string
  const router = useRouter()

  const [os, setOS] = useState<OrdemServico | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [sending, setSending] = useState(false)
  const [sendError, setSendError] = useState<string | null>(null)
  const [pix, setPix] = useState<PixResponse | null>(null)
  const [pixOpen, setPixOpen] = useState(false)
  const [lembretes, setLembretes] = useState<LembreteResponse[]>([])
  const [newItem, setNewItem] = useState({ descricao: '', tipo: 'mao_obra' as const, quantidade: '1', valor_unitario: '0' })
  const [editingItem, setEditingItem] = useState<ItemOS | null>(null)

  const fetchOS = async () => {
    try { setOS(await getOS(id)) } catch (err) { setError(String(err)) }
  }
  const fetchLembretes = async () => {
    try { setLembretes(await getLembretes(id)) } catch { /* silent */ }
  }

  useEffect(() => {
    setLoading(true)
    Promise.all([fetchOS(), fetchLembretes()]).finally(() => setLoading(false))
  }, [id])

  const handleSendAprovacao = async () => {
    setSending(true); setSendError(null)
    try {
      const result = await enviarAprovacao(id)
      alert(`Link enviado! Expira em: ${new Date(result.expira_em).toLocaleDateString('pt-BR')}`)
      fetchOS()
    } catch (err) { setSendError(String(err)) }
    finally { setSending(false) }
  }

  const handleAddItem = async () => {
    if (!newItem.descricao.trim()) return
    await addItem(id, { ...newItem, quantidade: Number(newItem.quantidade), valor_unitario: newItem.valor_unitario })
    setNewItem({ descricao: '', tipo: 'mao_obra', quantidade: '1', valor_unitario: '0' })
    fetchOS()
  }

  const handleUpdateItem = async () => {
    if (!editingItem) return
    await updateItem(id, editingItem.id, { descricao: editingItem.descricao, tipo: editingItem.tipo, quantidade: Number(editingItem.quantidade), valor_unitario: editingItem.valor_unitario })
    setEditingItem(null); fetchOS()
  }

  if (loading) return <div className="p-8"><Spinner /></div>
  if (error) return <div className="p-8 text-sm text-red-500">Erro: {error}</div>
  if (!os) return null

  const editable = os.status === 'rascunho' || os.status === 'em_andamento'
  const totalPecas = Number(os.total_pecas ?? 0)
  const totalMaoObra = Number(os.total_mao_obra ?? 0)

  return (
    <div className="p-4 md:p-7 max-w-2xl space-y-6">
      {/* Header */}
      <div className="bg-surface border border-line rounded-lg p-5">
        <div className="flex items-center justify-between mb-3">
          <span className="font-mono text-[13px] text-mute font-medium">{os.numero}</span>
          <StatusBadge status={os.status} />
        </div>
        {os.descricao_estruturada ? (
          <p className="text-[13px] text-body leading-relaxed">{os.descricao_estruturada}</p>
        ) : (
          <div className="flex items-center gap-2 text-[13px] text-mute">
            <Spinner />
            <span>Aguardando análise de IA…</span>
          </div>
        )}
        {(totalPecas > 0 || totalMaoObra > 0) && (
          <div className="mt-4 pt-4 border-t border-line-soft flex items-center gap-6 text-[13px]">
            <div>
              <span className="text-mute">Peças: </span>
              <span className="font-mono font-semibold text-gunmetal">R$ {totalPecas.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</span>
            </div>
            <div>
              <span className="text-mute">Mão de obra: </span>
              <span className="font-mono font-semibold text-gunmetal">R$ {totalMaoObra.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</span>
            </div>
            <div className="ml-auto">
              <span className="text-mute">Total: </span>
              <span className="font-mono text-[16px] font-bold text-gunmetal">R$ {Number(os.total).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</span>
            </div>
          </div>
        )}
      </div>

      {/* Fotos */}
      <Section title="Fotos">
        <FotoUpload osId={id} onUploaded={fetchOS} />
        {os.fotos.length > 0 && (
          <p className="mt-1.5 text-xs text-mute">{os.fotos.length} foto(s) anexada(s)</p>
        )}
      </Section>

      {/* Voz */}
      <Section title="Áudio de voz">
        <VozUpload osId={id} onProcessing={fetchOS} />
      </Section>

      {/* Mecânico */}
      <Section title="Mecânico">
        <MecanicoSelect osId={os.id} mecanicoId={os.mecanico_id ?? null} mecanicoNome={os.mecanico_nome ?? null} onAtribuir={fetchOS} />
      </Section>

      {/* Itens */}
      <Section title="Itens do orçamento">
        <div className="space-y-2">
          {os.itens.map((item) => (
            <ItemRow key={item.id} item={item} editable={editable} onEdit={setEditingItem} onDelete={async (itemId) => { await deleteItem(id, itemId); fetchOS() }} />
          ))}
          {os.itens.length === 0 && (
            <p className="text-[13px] text-mute text-center py-4">Nenhum item adicionado.</p>
          )}
        </div>

        {editable && (
          <div className="mt-3 space-y-2.5 pt-3 border-t border-line-soft">
            <input className={inputCls} placeholder="Descrição do item" value={newItem.descricao} onChange={(e) => setNewItem({ ...newItem, descricao: e.target.value })} />
            <div className="grid grid-cols-2 gap-2">
              <input type="number" min="0" className={inputCls} placeholder="Qtd" value={newItem.quantidade} onChange={(e) => setNewItem({ ...newItem, quantidade: e.target.value })} />
              <input type="number" min="0" className={inputCls} placeholder="Valor unit." value={newItem.valor_unitario} onChange={(e) => setNewItem({ ...newItem, valor_unitario: e.target.value })} />
            </div>
            <button onClick={handleAddItem} className="h-9 px-3.5 border border-line bg-surface text-[13px] font-medium text-gunmetal rounded-md hover:border-gunmetal transition-colors">
              + Adicionar item
            </button>
          </div>
        )}

        {editingItem && (
          <div className="mt-3 p-4 bg-surface-2 border border-line rounded-lg space-y-2.5">
            <p className="text-[12px] font-semibold text-mute">Editando item</p>
            <input className={inputCls} value={editingItem.descricao} onChange={(e) => setEditingItem({ ...editingItem, descricao: e.target.value })} />
            <div className="flex gap-2">
              <button onClick={handleUpdateItem} className="h-9 px-3.5 bg-gunmetal text-white text-[13px] font-semibold rounded-md hover:bg-black transition-colors">Salvar</button>
              <button onClick={() => setEditingItem(null)} className="h-9 px-3.5 border border-line bg-surface text-[13px] text-gunmetal rounded-md hover:border-gunmetal transition-colors">Cancelar</button>
            </div>
          </div>
        )}
      </Section>

      <CotacaoPanel
        osId={os.id}
        onAdicionarItem={({ tipo, descricao, quantidade, preco_unitario }) => {
          addItem(os.id, { tipo, descricao, quantidade, preco_unitario: parseFloat(preco_unitario) }).then(fetchOS)
        }}
      />

      {sendError && <p className="text-sm text-red-500">{sendError}</p>}

      {/* Actions */}
      <div className="space-y-2.5">
        {os.status === 'rascunho' && (
          <button onClick={handleSendAprovacao} disabled={sending} className="w-full h-10 bg-gunmetal text-white text-[13px] font-semibold rounded-md hover:bg-black transition-colors disabled:opacity-50">
            {sending ? 'Enviando…' : 'Enviar para aprovação'}
          </button>
        )}
        {os.status === 'aprovada' && (
          <button onClick={async () => { await iniciarOS(id); fetchOS() }} className="w-full h-10 bg-gunmetal text-white text-[13px] font-semibold rounded-md hover:bg-black transition-colors">
            Iniciar OS
          </button>
        )}
        {os.status === 'em_andamento' && (
          <button onClick={async () => { await concluirOS(id); fetchOS() }} className="w-full h-10 bg-gunmetal text-white text-[13px] font-semibold rounded-md hover:bg-black transition-colors">
            Concluir OS
          </button>
        )}
        {os.status === 'concluida' && (
          <div className="flex gap-2">
            <button onClick={async () => { await pagarOS(id); fetchOS() }} className="flex-1 h-10 bg-gunmetal text-white text-[13px] font-semibold rounded-md hover:bg-black transition-colors">
              Registrar pagamento
            </button>
            <button onClick={async () => { const data = await getPixOS(id); setPix(data); setPixOpen(true) }} className="flex-1 h-10 border border-line bg-surface text-gunmetal text-[13px] font-medium rounded-md hover:border-gunmetal transition-colors">
              Gerar Pix
            </button>
          </div>
        )}
        {os.status === 'pago' && (
          <div className="rounded-lg bg-green-soft border border-green/20 p-4">
            <p className="text-[14px] font-semibold text-green">Pagamento registrado ✓</p>
            {os.nfse_numero && <p className="text-[13px] text-body mt-1">NFS-e: {os.nfse_numero}</p>}
          </div>
        )}
      </div>

      {lembretes.length > 0 && (
        <Section title="Lembretes">
          <LembreteList lembretes={lembretes} onCancel={async (lembreteId) => { await cancelLembrete(lembreteId); fetchLembretes() }} />
        </Section>
      )}

      <PixModal open={pixOpen} onClose={() => setPixOpen(false)} pix={pix} />
    </div>
  )
}
