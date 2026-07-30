'use client'

import { useEffect, useState } from 'react'
import { criarFornecedor, getFornecedores, patchFornecedor } from '@/lib/api'
import type { Fornecedor } from '@/lib/types'
import { SkeletonEquipe } from '@/components/primitives/Skeleton'
import { EmptyState, EmptyIcon } from '@/components/primitives/EmptyState'
import { FieldGrid, FormAlert } from '@/components/primitives/Form'
import { FormField } from '@/components/primitives/FormField'
import { PhoneInput } from '@/components/primitives/MaskedInputs'
import { Button } from '@/components/primitives/Button'

const SECTION_TITLE = 'text-section font-semibold text-ink-12'
const SECTION_SUB = 'text-caption text-ink-7 mt-0.5'

export function FornecedoresTab() {
  const [fornecedores, setFornecedores] = useState<Fornecedor[]>([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [newNome, setNewNome] = useState('')
  const [newWhatsapp, setNewWhatsapp] = useState('')
  const [newEsp, setNewEsp] = useState('')
  const [adding, setAdding] = useState(false)
  const [editing, setEditing] = useState<Fornecedor | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    getFornecedores()
      .then(setFornecedores)
      .catch((e) => setError(String(e)))
      .finally(() => setLoading(false))
  }, [])

  async function add(e: React.FormEvent) {
    e.preventDefault()
    if (!newNome.trim()) return
    setAdding(true)
    setError('')
    try {
      const created = await criarFornecedor({
        nome: newNome.trim(),
        whatsapp: newWhatsapp.trim() || null,
        especialidade: newEsp.trim() || null,
      })
      setFornecedores((prev) => [...prev, created].sort((a, b) => a.nome.localeCompare(b.nome)))
      setNewNome('')
      setNewWhatsapp('')
      setNewEsp('')
      setShowForm(false)
    } catch (err) {
      setError(String(err))
    } finally {
      setAdding(false)
    }
  }

  async function saveEdit() {
    if (!editing) return
    try {
      const updated = await patchFornecedor(editing.id, {
        nome: editing.nome,
        whatsapp: editing.whatsapp,
        especialidade: editing.especialidade,
      })
      setFornecedores((prev) => prev.map((f) => (f.id === updated.id ? updated : f)))
      setEditing(null)
    } catch (err) {
      setError(String(err))
    }
  }

  async function toggleAtivo(f: Fornecedor) {
    try {
      const updated = await patchFornecedor(f.id, { ativo: !f.ativo })
      setFornecedores((prev) => prev.map((x) => (x.id === updated.id ? updated : x)))
    } catch (err) {
      setError(String(err))
    }
  }

  if (loading) return <SkeletonEquipe rows={3} />

  return (
    <div className="space-y-5">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className={SECTION_TITLE}>Fornecedores de peças</p>
          <p className={SECTION_SUB}>
            Cadastre os fornecedores que você usa pra que o "Pedir" envie WhatsApp automaticamente.
          </p>
        </div>
        {!showForm && (
          <Button onClick={() => setShowForm(true)} size="lg" className="shrink-0">
            + Novo fornecedor
          </Button>
        )}
      </div>

      {error && <FormAlert tone="danger">{error}</FormAlert>}

      {showForm && (
        <form onSubmit={add} className="bg-surface-2 border border-line rounded-lg p-4 space-y-3">
          <p className="text-micro font-semibold text-ink-7 uppercase">Novo fornecedor</p>
          <FieldGrid cols={2}>
            <FormField label="Nome">
              <input
                value={newNome}
                onChange={(e) => setNewNome(e.target.value)}
                placeholder="AutoPeças BR"
                className="input"
                autoFocus
                required
              />
            </FormField>
            <FormField label="WhatsApp">
              <PhoneInput value={newWhatsapp} onChange={setNewWhatsapp} />
            </FormField>
          </FieldGrid>
          <FormField label="Especialidade" optional>
            <input
              value={newEsp}
              onChange={(e) => setNewEsp(e.target.value)}
              placeholder="Filtros, freios, suspensão..."
              className="input"
            />
          </FormField>
          <div className="flex justify-end gap-2 pt-1">
            <Button
              type="button"
              variant="ghost"
              size="lg"
              onClick={() => { setShowForm(false); setNewNome(''); setNewWhatsapp(''); setNewEsp('') }}
            >
              Cancelar
            </Button>
            <Button type="submit" size="lg" loading={adding}>
              {adding ? 'Salvando...' : 'Salvar'}
            </Button>
          </div>
        </form>
      )}

      {fornecedores.length === 0 && !showForm ? (
        <EmptyState
          icon={EmptyIcon.truck}
          title="Nenhum fornecedor cadastrado"
          description="Cadastre os fornecedores que você usa pra que o botão Pedir envie WhatsApp automaticamente."
          inline
          action={
            <Button size="sm" onClick={() => setShowForm(true)}>
              + Novo fornecedor
            </Button>
          }
        />
      ) : (
        <div className="space-y-2">
          {fornecedores.map((f) => (
            <div
              key={f.id}
              className={`bg-surface border border-line rounded-lg p-3.5 ${!f.ativo ? 'opacity-50' : ''}`}
            >
              {editing?.id === f.id ? (
                <div className="space-y-2">
                  <FormField label="Nome">
                    <input
                      value={editing.nome}
                      onChange={(e) => setEditing({ ...editing, nome: e.target.value })}
                      className="input"
                      placeholder="Nome"
                    />
                  </FormField>
                  <FormField label="WhatsApp">
                    <PhoneInput
                      value={editing.whatsapp ?? ''}
                      onChange={(value) => setEditing({ ...editing, whatsapp: value })}
                    />
                  </FormField>
                  <FormField label="Especialidade" optional>
                    <input
                      value={editing.especialidade ?? ''}
                      onChange={(e) => setEditing({ ...editing, especialidade: e.target.value })}
                      className="input"
                      placeholder="Especialidade"
                    />
                  </FormField>
                  <div className="flex justify-end gap-2">
                    <Button type="button" variant="ghost" onClick={() => setEditing(null)}>
                      Cancelar
                    </Button>
                    <Button type="button" onClick={saveEdit}>
                      Salvar
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-body font-medium text-ink-12 truncate">{f.nome}</p>
                    <p className="text-caption text-ink-7 font-mono truncate">
                      {f.whatsapp ?? <span className="font-sans italic">sem WhatsApp</span>}
                      {f.especialidade && <span className="font-sans"> · {f.especialidade}</span>}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <Button type="button" variant="quiet" size="sm" onClick={() => setEditing(f)}>
                      Editar
                    </Button>
                    <Button type="button" variant="quiet" size="sm" onClick={() => toggleAtivo(f)}>
                      {f.ativo ? 'Desativar' : 'Ativar'}
                    </Button>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
