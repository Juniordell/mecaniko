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
const selectCls = 'h-[38px] px-3 bg-surface border border-line rounded-md text-sm text-gunmetal focus:outline-none focus:border-gunmetal focus:ring-[3px] focus:ring-gunmetal/6 transition-all'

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
  const [sendSuccess, setSendSuccess] = useState<string | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)
  const [pix, setPix] = useState<PixResponse | null>(null)
  const [pixOpen, setPixOpen] = useState(false)
  const [lembretes, setLembretes] = useState<LembreteResponse[]>([])
  const [newItem, setNewItem] = useState({ descricao: '', tipo: 'mao_obra' as 'mao_obra' | 'peca', quantidade: '1', valor_unitario: '' })
  const [editingItem, setEditingItem] = useState<ItemOS | null>(null)
  const [itemError, setItemError] = useState<string | null>(null)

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
    setSending(true); setSendError(null); setSendSuccess(null)
    try {
      const result = await enviarAprovacao(id)
      const expiry = new Date(result.expira_em).toLocaleDateString('pt-BR')
      setSendSuccess(`Link enviado via WhatsApp! Expira em ${expiry}.`)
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

  const handleAction = async (fn: () => Promise<unknown>, label: string) => {
    setActionError(null)
    try {
      await fn()
      fetchOS()
    } catch {
      setActionError(`Falha ao ${label}. Tente novamente.`)
    }
  }

  const handleAddItem = async () => {
    if (!newItem.descricao.trim()) { setItemError('Informe a descrição do item.'); return }
    const valor = parseFloat(newItem.valor_unitario)
    if (!newItem.valor_unitario || isNaN(valor) || valor < 0) { setItemError('Informe um valor unitário válido.'); return }
    setItemError(null)
    try {
      await addItem(id, {
        descricao: newItem.descricao.trim(),
        tipo: newItem.tipo,
        quantidade: Number(newItem.quantidade) || 1,
        valor_unitario: valor,
      })
      setNewItem({ descricao: '', tipo: 'mao_obra', quantidade: '1', valor_unitario: '' })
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

  if (loading) return <div className="p-8"><Spinner /></div>
  if (error) return <div className="p-8 text-sm text-red-500">Erro: {error}</div>
  if (!os) return null

  const editable = os.status === 'rascunho' || os.status === 'aprovada' || os.status === 'em_andamento'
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
          <p className="text-[13px] text-faint italic">Nenhuma descrição informada.</p>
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
            <ItemRow
              key={item.id}
              item={item}
              editable={editable}
              onEdit={(i) => { setEditingItem(i); setItemError(null) }}
              onDelete={handleDeleteItem}
            />
          ))}
          {os.itens.length === 0 && (
            <p className="text-[13px] text-mute text-center py-4">Nenhum item adicionado.</p>
          )}
        </div>

        {itemError && (
          <p className="mt-2 text-xs text-red-500">{itemError}</p>
        )}

        {editable && !editingItem && (
          <div className="mt-3 pt-3 border-t border-line-soft space-y-3">
            <div className="flex flex-col gap-1">
              <label className="text-xs font-semibold text-gunmetal">Descrição</label>
              <input
                className={inputCls}
                placeholder="Ex: Troca de pastilha de freio dianteira"
                value={newItem.descricao}
                onChange={(e) => setNewItem({ ...newItem, descricao: e.target.value })}
              />
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div className="flex flex-col gap-1">
                <label className="text-xs font-semibold text-gunmetal">Tipo</label>
                <select
                  className={selectCls + ' w-full'}
                  value={newItem.tipo}
                  onChange={(e) => setNewItem({ ...newItem, tipo: e.target.value as 'mao_obra' | 'peca' })}
                >
                  <option value="mao_obra">Mão de obra</option>
                  <option value="peca">Peça</option>
                </select>
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-xs font-semibold text-gunmetal">Quantidade</label>
                <input
                  type="number"
                  min="1"
                  className={inputCls}
                  placeholder="1"
                  value={newItem.quantidade}
                  onChange={(e) => setNewItem({ ...newItem, quantidade: e.target.value })}
                />
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-xs font-semibold text-gunmetal">Valor unit. (R$)</label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  className={inputCls}
                  placeholder="0,00"
                  value={newItem.valor_unitario}
                  onChange={(e) => setNewItem({ ...newItem, valor_unitario: e.target.value })}
                />
              </div>
            </div>
            <button
              onClick={handleAddItem}
              className="h-9 px-3.5 border border-line bg-surface text-[13px] font-medium text-gunmetal rounded-md hover:border-gunmetal transition-colors"
            >
              + Adicionar item
            </button>
          </div>
        )}

        {editingItem && (
          <div className="mt-3 p-4 bg-surface-2 border border-line rounded-lg space-y-3">
            <p className="text-[12px] font-semibold text-gunmetal uppercase tracking-wider">Editar item</p>
            <div className="flex flex-col gap-1">
              <label className="text-xs font-semibold text-gunmetal">Descrição</label>
              <input
                className={inputCls}
                value={editingItem.descricao}
                onChange={(e) => setEditingItem({ ...editingItem, descricao: e.target.value })}
              />
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div className="flex flex-col gap-1">
                <label className="text-xs font-semibold text-gunmetal">Tipo</label>
                <select
                  className={selectCls + ' w-full'}
                  value={editingItem.tipo}
                  onChange={(e) => setEditingItem({ ...editingItem, tipo: e.target.value as 'mao_obra' | 'peca' })}
                >
                  <option value="mao_obra">Mão de obra</option>
                  <option value="peca">Peça</option>
                </select>
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-xs font-semibold text-gunmetal">Quantidade</label>
                <input
                  type="number"
                  min="1"
                  className={inputCls}
                  value={editingItem.quantidade}
                  onChange={(e) => setEditingItem({ ...editingItem, quantidade: e.target.value })}
                />
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-xs font-semibold text-gunmetal">Valor unit. (R$)</label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  className={inputCls}
                  value={editingItem.valor_unitario}
                  onChange={(e) => setEditingItem({ ...editingItem, valor_unitario: e.target.value })}
                />
              </div>
            </div>
            <div className="flex gap-2 pt-1">
              <button onClick={handleUpdateItem} className="h-9 px-4 bg-gunmetal text-white text-[13px] font-semibold rounded-md hover:bg-black transition-colors">Salvar</button>
              <button onClick={() => { setEditingItem(null); setItemError(null) }} className="h-9 px-3.5 border border-line bg-surface text-[13px] text-gunmetal rounded-md hover:border-gunmetal transition-colors">Cancelar</button>
            </div>
          </div>
        )}
      </Section>

      <CotacaoPanel
        osId={os.id}
        onAdicionarItem={({ tipo, descricao, quantidade, valor_unitario }) => {
          addItem(os.id, {
            tipo,
            descricao,
            quantidade,
            valor_unitario: parseFloat(valor_unitario),
          }).then(fetchOS).catch((err) => setItemError(`Erro ao adicionar peça: ${String(err)}`))
        }}
      />

      {/* Actions */}
      <div className="space-y-2.5">
        {sendSuccess && (
          <div className="rounded-lg bg-green-soft border border-green/20 p-3">
            <p className="text-[13px] text-green">{sendSuccess}</p>
          </div>
        )}
        {sendError && <p className="text-sm text-red-500">{sendError}</p>}
        {actionError && <p className="text-sm text-red-500">{actionError}</p>}

        {os.status === 'rascunho' && (
          <button
            onClick={handleSendAprovacao}
            disabled={sending}
            className="w-full h-10 bg-gunmetal text-white text-[13px] font-semibold rounded-md hover:bg-black transition-colors disabled:opacity-50"
          >
            {sending ? 'Enviando…' : 'Enviar para aprovação'}
          </button>
        )}
        {os.status === 'aprovada' && (
          <button
            onClick={() => handleAction(() => iniciarOS(id), 'iniciar OS')}
            className="w-full h-10 bg-gunmetal text-white text-[13px] font-semibold rounded-md hover:bg-black transition-colors"
          >
            Iniciar OS
          </button>
        )}
        {os.status === 'em_andamento' && (
          <button
            onClick={() => handleAction(() => concluirOS(id), 'concluir OS')}
            className="w-full h-10 bg-gunmetal text-white text-[13px] font-semibold rounded-md hover:bg-black transition-colors"
          >
            Concluir OS
          </button>
        )}
        {os.status === 'concluida' && (
          <div className="flex gap-2">
            <button
              onClick={() => handleAction(() => pagarOS(id), 'registrar pagamento')}
              className="flex-1 h-10 bg-gunmetal text-white text-[13px] font-semibold rounded-md hover:bg-black transition-colors"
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
              className="flex-1 h-10 border border-line bg-surface text-gunmetal text-[13px] font-medium rounded-md hover:border-gunmetal transition-colors"
            >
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
        {os.status === 'aguardando_aprovacao' && (
          <div className="rounded-lg bg-surface-2 border border-line p-4">
            <p className="text-[13px] text-mute">Aguardando aprovação do cliente…</p>
            {os.token_expira_em && (
              <p className="text-[12px] text-faint mt-1">
                Expira em {new Date(os.token_expira_em).toLocaleDateString('pt-BR')}
              </p>
            )}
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
