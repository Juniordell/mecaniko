'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { signupOficina } from '@/lib/api'

export default function CadastroPage() {
  const router = useRouter()
  const [nome, setNome] = useState('')
  const [email, setEmail] = useState('')
  const [senha, setSenha] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError('')
    try {
      const data = await signupOficina(nome, email, senha)
      localStorage.setItem('mecaniko_api_key', data.api_key)
      router.push('/os')
    } catch {
      setError('Email já cadastrado')
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="min-h-screen flex items-center justify-center bg-gunmetal text-offwhite px-4">
      <form onSubmit={handleSubmit} className="w-full max-w-sm space-y-4">
        <h1 className="text-2xl font-bold text-center mb-6">Criar conta</h1>

        <div className="flex flex-col gap-1">
          <label htmlFor="nome">Nome</label>
          <input
            id="nome"
            type="text"
            value={nome}
            onChange={(e) => setNome(e.target.value)}
            className="rounded px-3 py-2 bg-white/10 text-offwhite"
          />
        </div>

        <div className="flex flex-col gap-1">
          <label htmlFor="email">Email</label>
          <input
            id="email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="rounded px-3 py-2 bg-white/10 text-offwhite"
          />
        </div>

        <div className="flex flex-col gap-1">
          <label htmlFor="senha">Senha</label>
          <input
            id="senha"
            type="password"
            value={senha}
            onChange={(e) => setSenha(e.target.value)}
            className="rounded px-3 py-2 bg-white/10 text-offwhite"
          />
        </div>

        {error && <p className="text-red-400 text-sm">{error}</p>}

        <button
          type="submit"
          disabled={loading}
          className="w-full bg-yellow text-gunmetal font-bold py-3 rounded-full hover:opacity-90 transition"
        >
          {loading ? 'Criando conta…' : 'Criar conta'}
        </button>
      </form>
    </main>
  )
}
