'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { signupOficina } from '@/lib/api'
import { AuthPanel } from '@/components/auth/AuthPanel'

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
    <div className="auth">
      <AuthPanel />

      <div className="auth__form-wrap">
        <div className="auth__card">
          <h1 className="auth__title">Criar conta</h1>
          <p className="auth__sub">30 dias grátis. Sem cartão de crédito.</p>

          <form onSubmit={handleSubmit} className="space-y-3.5">
            <div className="field">
              <label htmlFor="nome" className="field__label">Nome da oficina</label>
              <input
                id="nome"
                type="text"
                value={nome}
                onChange={(e) => setNome(e.target.value)}
                placeholder="Oficina do Zé"
                className="input"
              />
            </div>

            <div className="field">
              <label htmlFor="email" className="field__label">Email de trabalho</label>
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
                placeholder="Mínimo 8 caracteres"
                autoComplete="new-password"
                className="input"
              />
              <span className="field__hint">Use letras, números e ao menos um símbolo.</span>
            </div>

            {error && <p className="text-xs text-red">{error}</p>}

            <button
              type="submit"
              disabled={loading}
              className="btn btn--primary btn--lg btn--block mt-2"
            >
              {loading ? 'Criando conta…' : 'Criar conta gratuita'}
            </button>
          </form>

          <p className="text-body text-ink-7 mt-6 text-center">
            Já tem conta?{' '}
            <Link href="/login" className="text-ink-12 font-semibold hover:underline">
              Entrar
            </Link>
          </p>
        </div>
      </div>
    </div>
  )
}
