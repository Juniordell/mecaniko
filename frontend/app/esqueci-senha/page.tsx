'use client'

import { useState } from 'react'
import Link from 'next/link'
import { forgotPassword } from '@/lib/api'
import { AuthPanel } from '@/components/auth/AuthPanel'

export default function EsqueciSenhaPage() {
  const [email, setEmail] = useState('')
  const [loading, setLoading] = useState(false)
  const [sent, setSent] = useState(false)
  const [error, setError] = useState('')

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError('')
    try {
      await forgotPassword(email.trim().toLowerCase())
      setSent(true)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Tente de novo em instantes.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="auth">
      <AuthPanel />

      <div className="auth__form-wrap">
        <div className="auth__card">
          <h1 className="auth__title">Esqueci minha senha</h1>
          <p className="auth__sub">
            {sent
              ? 'Se o email estiver cadastrado, enviamos um link para redefinir a senha. Verifique sua caixa de entrada.'
              : 'Digite o email da sua conta. Enviaremos um link para redefinir a senha.'}
          </p>

          {!sent ? (
            <form onSubmit={handleSubmit} className="space-y-3.5">
              <div className="field">
                <label htmlFor="email" className="field__label">Email</label>
                <input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="ze@oficina.com.br"
                  className="input"
                  required
                  autoFocus
                />
              </div>

              {error && <p className="field__error">{error}</p>}

              <button
                type="submit"
                disabled={loading || !email.trim()}
                className="btn btn--primary btn--lg btn--block mt-2"
              >
                {loading ? 'Enviando…' : 'Enviar link de redefinição'}
              </button>
            </form>
          ) : (
            <div className="space-y-3.5">
              <div className="field__hint">
                O link expira em 1 hora. Se não receber em alguns minutos, confira a pasta de spam ou tente de novo.
              </div>
              <button
                type="button"
                onClick={() => { setSent(false); setEmail('') }}
                className="btn btn--ghost btn--lg btn--block"
              >
                Reenviar para outro email
              </button>
            </div>
          )}

          <p className="text-body text-ink-7 mt-6 text-center">
            <Link href="/login" className="text-ink-12 font-semibold hover:underline">
              ← Voltar pro login
            </Link>
          </p>
        </div>
      </div>
    </div>
  )
}
