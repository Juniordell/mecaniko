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
    <main className="p-4 max-w-md mx-auto">
      <h1 className="text-xl font-bold mb-6">Configurações</h1>
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <div className="flex flex-col gap-1">
          <label htmlFor="nome">Nome</label>
          <input
            id="nome"
            value={nome}
            onChange={(e) => setNome(e.target.value)}
            className="border rounded px-3 py-2"
          />
        </div>
        <div className="flex flex-col gap-1">
          <label htmlFor="pix_key">Chave PIX</label>
          <input
            id="pix_key"
            value={pixKey}
            onChange={(e) => setPixKey(e.target.value)}
            className="border rounded px-3 py-2"
          />
        </div>
        <div className="flex flex-col gap-1">
          <label htmlFor="cnpj">CNPJ</label>
          <input
            id="cnpj"
            value={cnpj}
            onChange={(e) => setCnpj(e.target.value)}
            className="border rounded px-3 py-2"
          />
        </div>
        <button
          type="submit"
          disabled={saving}
          className="bg-yellow text-black font-semibold py-2 rounded disabled:opacity-50"
        >
          Salvar
        </button>
        {saved && <p>Salvo!</p>}
      </form>
    </main>
  )
}
