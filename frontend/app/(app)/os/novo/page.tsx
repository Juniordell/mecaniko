'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { criarOS } from '@/lib/api'
import { Button } from '@/components/primitives/Button'
import { Input } from '@/components/primitives/Input'

export default function NovaOSPage() {
  const router = useRouter()
  const [form, setForm] = useState({
    nome_cliente: '',
    telefone_cliente: '',
    placa: '',
    marca: '',
    modelo: '',
    ano: new Date().getFullYear(),
  })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm((prev) => ({ ...prev, [k]: k === 'ano' ? Number(e.target.value) : e.target.value }))

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError(null)
    try {
      const { nome_cliente, ...rest } = form
      const body = nome_cliente ? { ...rest, nome_cliente } : rest
      const os = await criarOS(body)
      router.push(`/os/${os.id}`)
    } catch (err) {
      setError(String(err))
      setLoading(false)
    }
  }

  return (
    <main className="min-h-screen bg-gunmetal text-offwhite p-4 max-w-lg mx-auto">
      <h1 className="text-lg font-semibold mb-6">Nova Ordem de Serviço</h1>
      <form onSubmit={submit} className="space-y-4">
        <div>
          <label className="block text-xs text-offwhite/60 mb-1">Nome do cliente (opcional)</label>
          <Input
            placeholder="João da Silva"
            value={form.nome_cliente}
            onChange={set('nome_cliente')}
          />
        </div>
        <div>
          <label className="block text-xs text-offwhite/60 mb-1">Telefone do cliente</label>
          <Input
            placeholder="+5511999999999"
            value={form.telefone_cliente}
            onChange={set('telefone_cliente')}
            required
          />
        </div>
        <div>
          <label className="block text-xs text-offwhite/60 mb-1">Placa</label>
          <Input
            placeholder="ABC-1234 ou ABC1D23"
            value={form.placa}
            onChange={set('placa')}
            required
          />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs text-offwhite/60 mb-1">Marca</label>
            <Input placeholder="Fiat" value={form.marca} onChange={set('marca')} required />
          </div>
          <div>
            <label className="block text-xs text-offwhite/60 mb-1">Modelo</label>
            <Input placeholder="Uno" value={form.modelo} onChange={set('modelo')} required />
          </div>
        </div>
        <div>
          <label className="block text-xs text-offwhite/60 mb-1">Ano</label>
          <Input
            type="number"
            min={1950}
            max={2030}
            value={form.ano}
            onChange={set('ano')}
            required
          />
        </div>
        {error && <p className="text-sm text-red-400">{error}</p>}
        <Button type="submit" disabled={loading} className="w-full">
          {loading ? 'Criando…' : 'Criar OS'}
        </Button>
      </form>
    </main>
  )
}
