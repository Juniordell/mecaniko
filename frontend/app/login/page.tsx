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
    <div className="auth">
      <AuthPanel />

      <div className="auth__form-wrap">
        <div className="auth__card">
          <h1 className="auth__title">Entrar</h1>
          <p className="auth__sub">Bem-vindo de volta. Acesse sua oficina.</p>

          <form onSubmit={handleSubmit} className="space-y-3.5">
            <div className="field">
              <label htmlFor="email" className="field__label">Email</label>
              <input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="zé@oficina.com.br"
                inputMode="email"
                autoComplete="email"
                autoCapitalize="none"
                className="input"
              />
            </div>

            <div className="field">
              <label htmlFor="senha" className="field__label">Senha</label>
              <input
                id="senha"
                type="password"
                value={senha}
                onChange={(e) => setSenha(e.target.value)}
                placeholder="••••••••"
                autoComplete="current-password"
                className="input"
              />
            </div>

            {error && <p className="field__error">{error}</p>}

            <button
              type="submit"
              disabled={loading}
              className="btn btn--primary btn--lg btn--block mt-2"
            >
              {loading ? 'Entrando…' : 'Entrar'}
            </button>
          </form>

          <p className="text-caption text-ink-7 mt-3 text-center">
            <Link href="/esqueci-senha" className="hover:text-ink-12 hover:underline">
              Esqueci minha senha
            </Link>
          </p>

          <p className="text-body text-ink-7 mt-6 text-center">
            Não tem conta?{' '}
            <Link href="/cadastro" className="text-ink-12 font-semibold hover:underline">
              Criar conta
            </Link>
          </p>
        </div>
      </div>
    </div>
  )
}
