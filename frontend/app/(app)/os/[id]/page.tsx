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
import { Button } from '@/components/primitives/Button'
import { Input } from '@/components/primitives/Input'
import { Spinner } from '@/components/primitives/Spinner'
import type { OrdemServico, ItemOS, PixResponse, LembreteResponse } from '@/lib/types'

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
    try {
      const data = await getOS(id)
      setOS(data)
    } catch (err) {
      setError(String(err))
    }
  }

  const fetchLembretes = async () => {
    try {
      const data = await getLembretes(id)
      setLembretes(data)
    } catch {
      // lembretes are non-critical; silent failure
    }
  }

  useEffect(() => {
    setLoading(true)
    Promise.all([fetchOS(), fetchLembretes()]).finally(() => setLoading(false))
  }, [id])

  const handleSendAprovacao = async () => {
    setSending(true)
    setSendError(null)
    try {
      const result = await enviarAprovacao(id)
      alert(`Link enviado! Expira em: ${new Date(result.expira_em).toLocaleDateString('pt-BR')}`)
      fetchOS()
    } catch (err) {
      setSendError(String(err))
    } finally {
      setSending(false)
    }
  }

  const handleAddItem = async () => {
    if (!newItem.descricao.trim()) return
    await addItem(id, { ...newItem, quantidade: Number(newItem.quantidade), valor_unitario: newItem.valor_unitario })
    setNewItem({ descricao: '', tipo: 'mao_obra', quantidade: '1', valor_unitario: '0' })
    fetchOS()
  }

  const handleUpdateItem = async () => {
    if (!editingItem) return
    await updateItem(id, editingItem.id, {
      descricao: editingItem.descricao,
      tipo: editingItem.tipo,
      quantidade: Number(editingItem.quantidade),
      valor_unitario: editingItem.valor_unitario,
    })
    setEditingItem(null)
    fetchOS()
  }

  const handleDeleteItem = async (itemId: string) => {
    await deleteItem(id, itemId)
    fetchOS()
  }

  const handleIniciar = async () => {
    await iniciarOS(id)
    fetchOS()
  }

  const handleConcluir = async () => {
    await concluirOS(id)
    fetchOS()
  }

  const handlePagar = async () => {
    await pagarOS(id)
    fetchOS()
  }

  const handleGetPix = async () => {
    const data = await getPixOS(id)
    setPix(data)
    setPixOpen(true)
  }

  if (loading) return <div className="p-8"><Spinner /></div>
  if (error) return <div className="p-8 text-red-400">Erro: {error}</div>
  if (!os) return null

  const editable = os.status === 'rascunho' || os.status === 'em_andamento'

  return (
    <main className="min-h-screen bg-gunmetal text-offwhite p-4 max-w-lg mx-auto space-y-6">
      <div>
        <div className="flex items-center justify-between">
          <span className="font-mono text-sm text-offwhite/50">{os.numero}</span>
          <StatusBadge status={os.status} />
        </div>
        {os.descricao_estruturada ? (
          <p className="mt-3 text-sm text-offwhite/80">{os.descricao_estruturada}</p>
        ) : (
          <div className="mt-3 flex items-center gap-2 text-sm text-offwhite/40">
            <Spinner />
            <span>Aguardando análise de IA…</span>
          </div>
        )}
      </div>

      <div>
        <h2 className="text-xs text-offwhite/40 uppercase tracking-wide mb-2">Fotos</h2>
        <FotoUpload osId={id} onUploaded={fetchOS} />
        {os.fotos.length > 0 && (
          <p className="mt-1 text-xs text-offwhite/40">{os.fotos.length} foto(s) anexada(s)</p>
        )}
      </div>

      <div>
        <h2 className="text-xs text-offwhite/40 uppercase tracking-wide mb-2">Áudio de voz</h2>
        <VozUpload osId={id} onProcessing={fetchOS} />
      </div>

      <div>
        <h2 className="text-xs text-offwhite/40 uppercase tracking-wide mb-2">Mecânico</h2>
        <MecanicoSelect
          osId={os.id}
          mecanicoId={os.mecanico_id ?? null}
          mecanicoNome={os.mecanico_nome ?? null}
          onAtribuir={fetchOS}
        />
      </div>

      <div>
        <h2 className="text-xs text-offwhite/40 uppercase tracking-wide mb-2">Itens do orçamento</h2>
        <div className="space-y-2">
          {os.itens.map((item) => (
            <ItemRow
              key={item.id}
              item={item}
              editable={editable}
              onEdit={setEditingItem}
              onDelete={handleDeleteItem}
            />
          ))}
        </div>

        {editable && (
          <div className="mt-3 space-y-2">
            <Input
              placeholder="Descrição do item"
              value={newItem.descricao}
              onChange={(e) => setNewItem({ ...newItem, descricao: e.target.value })}
            />
            <div className="grid grid-cols-2 gap-2">
              <Input
                type="number"
                min="0"
                placeholder="Qtd"
                value={newItem.quantidade}
                onChange={(e) => setNewItem({ ...newItem, quantidade: e.target.value })}
              />
              <Input
                type="number"
                min="0"
                placeholder="Valor unit."
                value={newItem.valor_unitario}
                onChange={(e) => setNewItem({ ...newItem, valor_unitario: e.target.value })}
              />
            </div>
            <Button variant="secondary" size="sm" onClick={handleAddItem}>
              + Adicionar item
            </Button>
          </div>
        )}

        {editingItem && (
          <div className="mt-3 p-3 bg-white/10 rounded space-y-2">
            <p className="text-xs text-offwhite/60">Editando item</p>
            <Input
              value={editingItem.descricao}
              onChange={(e) => setEditingItem({ ...editingItem, descricao: e.target.value })}
            />
            <div className="flex gap-2">
              <Button size="sm" onClick={handleUpdateItem}>Salvar</Button>
              <Button variant="secondary" size="sm" onClick={() => setEditingItem(null)}>Cancelar</Button>
            </div>
          </div>
        )}
      </div>

      <CotacaoPanel
        osId={os.id}
        onAdicionarItem={({ tipo, descricao, quantidade, preco_unitario }) => {
          addItem(os.id, { tipo, descricao, quantidade, preco_unitario: parseFloat(preco_unitario) }).then(fetchOS)
        }}
      />

      {sendError && <p className="text-sm text-red-400">{sendError}</p>}

      <div className="space-y-2">
        {os.status === 'rascunho' && (
          <Button
            onClick={handleSendAprovacao}
            disabled={sending}
            className="w-full"
          >
            {sending ? 'Enviando…' : 'Enviar para aprovação'}
          </Button>
        )}

        {os.status === 'aprovada' && (
          <Button onClick={handleIniciar} className="w-full">
            Iniciar OS
          </Button>
        )}

        {os.status === 'em_andamento' && (
          <Button onClick={handleConcluir} className="w-full">
            Concluir OS
          </Button>
        )}

        {os.status === 'concluida' && (
          <>
            <Button onClick={handlePagar} className="w-full">
              Registrar pagamento
            </Button>
            <Button variant="secondary" onClick={handleGetPix} className="w-full">
              Gerar Pix
            </Button>
          </>
        )}

        {os.status === 'pago' && (
          <div className="rounded-lg bg-gunmetal/60 p-4 space-y-1 text-sm">
            <p className="text-yellow font-semibold">Pagamento registrado</p>
            {os.nfse_numero && (
              <p className="text-offwhite/70">NFS-e: {os.nfse_numero}</p>
            )}
          </div>
        )}
      </div>

      {lembretes.length > 0 && (
        <section className="space-y-2">
          <h2 className="text-sm font-semibold text-offwhite/50 uppercase tracking-wide">Lembretes</h2>
          <LembreteList
            lembretes={lembretes}
            onCancel={async (lembreteId) => {
              await cancelLembrete(lembreteId)
              fetchLembretes()
            }}
          />
        </section>
      )}

      <PixModal open={pixOpen} onClose={() => setPixOpen(false)} pix={pix} />
    </main>
  )
}
