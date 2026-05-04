'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { loginOficina } from '@/lib/api'
import { AuthPanel } from '@/components/auth/AuthPanel'

export default function LoginPage() {
  const router = useRouter()
  const [email, setEmail] = useState('')
  const [senha, setSenha] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError('')
    try {
      const data = await loginOficina(email, senha)
      localStorage.setItem('mecaniko_api_key', data.api_key)
      router.push('/os')
    } catch {
      setError('Email ou senha incorretos')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen grid md:grid-cols-2 bg-bg">
      <AuthPanel />

      <div className="flex items-center justify-center p-8 md:p-12">
        <div className="w-full max-w-[380px]">
          <h1 className="text-[26px] font-bold tracking-tight text-gunmetal mb-1.5">Entrar</h1>
          <p className="text-sm text-mute mb-7">Bem-vindo de volta. Acesse sua oficina.</p>

          <form onSubmit={handleSubmit} className="space-y-3.5">
            <div className="flex flex-col gap-1.5">
              <label htmlFor="email" className="text-xs font-semibold text-gunmetal">Email</label>
              <input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="zé@oficina.com.br"
                className="h-[38px] px-3 bg-surface border border-line rounded-md text-sm text-gunmetal placeholder:text-faint focus:outline-none focus:border-gunmetal focus:ring-[3px] focus:ring-gunmetal/6 transition-all"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="senha" className="text-xs font-semibold text-gunmetal">Senha</label>
              <input
                id="senha"
                type="password"
                value={senha}
                onChange={(e) => setSenha(e.target.value)}
                placeholder="••••••••"
                className="h-[38px] px-3 bg-surface border border-line rounded-md text-sm text-gunmetal placeholder:text-faint focus:outline-none focus:border-gunmetal focus:ring-[3px] focus:ring-gunmetal/6 transition-all"
              />
            </div>

            {error && <p className="text-xs text-red-500">{error}</p>}

            <button
              type="submit"
              disabled={loading}
              className="w-full h-10 bg-gunmetal text-white text-sm font-semibold rounded-md hover:bg-black transition-colors disabled:opacity-50 mt-2"
            >
              {loading ? 'Entrando…' : 'Entrar'}
            </button>
          </form>

          <p className="text-[13px] text-mute mt-6 text-center">
            Não tem conta?{' '}
            <Link href="/cadastro" className="text-gunmetal font-semibold hover:underline">
              Criar conta
            </Link>
          </p>
        </div>
      </div>
    </div>
  )
}
