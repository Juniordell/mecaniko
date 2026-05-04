'use client'

import { useEffect, useState } from 'react'
import { getMe, patchMe, OficinaMeResponse } from '@/lib/api'

export default function ConfiguracoesPage() {
  const [me, setMe] = useState<OficinaMeResponse | null>(null)
  const [nome, setNome] = useState('')
  const [pixKey, setPixKey] = useState('')
  const [cnpj, setCnpj] = useState('')
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)

  useEffect(() => {
    getMe().then((data) => {
      setMe(data)
      setNome(data.nome)
      setPixKey(data.pix_key ?? '')
      setCnpj(data.cnpj ?? '')
    })
  }, [])

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setSaving(true)
    setSaved(false)
    try {
      const updated = await patchMe({
        nome,
        pix_key: pixKey || null,
        cnpj: cnpj || null,
      })
      setMe(updated)
      setSaved(true)
    } finally {
      setSaving(false)
    }
  }

  return (
    <main className="min-h-screen bg-gunmetal text-offwhite p-4 max-w-md mx-auto">
      <h1 className="text-xl font-bold mb-6">Configurações</h1>
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <div className="flex flex-col gap-1">
          <label htmlFor="nome" className="text-xs text-offwhite/60">Nome da oficina</label>
          <input
            id="nome"
            value={nome}
            onChange={(e) => setNome(e.target.value)}
            className="w-full bg-white/10 rounded px-3 py-2 text-offwhite text-sm focus:outline-none focus:ring-1 focus:ring-yellow"
          />
        </div>
        <div className="flex flex-col gap-1">
          <label htmlFor="pix_key" className="text-xs text-offwhite/60">Chave PIX</label>
          <input
            id="pix_key"
            value={pixKey}
            onChange={(e) => setPixKey(e.target.value)}
            className="w-full bg-white/10 rounded px-3 py-2 text-offwhite text-sm focus:outline-none focus:ring-1 focus:ring-yellow"
          />
        </div>
        <div className="flex flex-col gap-1">
          <label htmlFor="cnpj" className="text-xs text-offwhite/60">CNPJ</label>
          <input
            id="cnpj"
            value={cnpj}
            onChange={(e) => setCnpj(e.target.value)}
            className="w-full bg-white/10 rounded px-3 py-2 text-offwhite text-sm focus:outline-none focus:ring-1 focus:ring-yellow"
          />
        </div>
        <button
          type="submit"
          disabled={saving}
          className="w-full bg-yellow text-gunmetal font-semibold py-3 rounded disabled:opacity-50"
        >
          {saving ? 'Salvando…' : 'Salvar'}
        </button>
        {saved && <p className="text-sm text-green-400 text-center">Configurações salvas!</p>}
      </form>
    </main>
  )
}
