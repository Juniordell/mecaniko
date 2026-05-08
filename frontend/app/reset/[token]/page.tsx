'use client'

import { useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import Link from 'next/link'
import { resetPasswordWithToken } from '@/lib/api'
import { AuthPanel } from '@/components/auth/AuthPanel'

export default function ResetPasswordPage() {
  const params = useParams()
  const router = useRouter()
  const token = String(params.token ?? '')

  const [senha, setSenha] = useState('')
  const [confirma, setConfirma] = useState('')
  const [loading, setLoading] = useState(false)
  const [done, setDone] = useState(false)
  const [error, setError] = useState('')

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError('')

    if (senha.length < 6) {
      setError('A senha precisa ter pelo menos 6 caracteres.')
      return
    }
    if (senha !== confirma) {
      setError('As senhas não conferem.')
      return
    }

    setLoading(true)
    try {
      await resetPasswordWithToken(token, senha)
      setDone(true)
      // Auto-redirect to login after 2s.
      setTimeout(() => router.push('/login'), 2000)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Falha ao redefinir senha.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="auth">
      <AuthPanel />

      <div className="auth__form-wrap">
        <div className="auth__card">
          <h1 className="auth__title">
            {done ? 'Senha redefinida!' : 'Nova senha'}
          </h1>
          <p className="auth__sub">
            {done
              ? 'Pronto. Redirecionando pro login…'
              : 'Escolha uma nova senha. Mínimo 6 caracteres.'}
          </p>

          {!done ? (
            <form onSubmit={handleSubmit} className="space-y-3.5">
              <div className="field">
                <label htmlFor="senha" className="field__label">Nova senha</label>
                <input
                  id="senha"
                  type="password"
                  value={senha}
                  onChange={(e) => setSenha(e.target.value)}
                  placeholder="••••••••"
                  className="input"
                  minLength={6}
                  required
                  autoFocus
                />
              </div>

              <div className="field">
                <label htmlFor="confirma" className="field__label">Confirmar senha</label>
                <input
                  id="confirma"
                  type="password"
                  value={confirma}
                  onChange={(e) => setConfirma(e.target.value)}
                  placeholder="••••••••"
                  className="input"
                  minLength={6}
                  required
                />
              </div>

              {error && <p className="field__error">{error}</p>}

              <button
                type="submit"
                disabled={loading}
                className="btn btn--primary btn--lg btn--block mt-2"
              >
                {loading ? 'Redefinindo…' : 'Redefinir senha'}
              </button>
            </form>
          ) : (
            <div className="text-body text-ink-9 text-center py-4">
              ✓ Tudo certo. Você já pode entrar com a nova senha.
            </div>
          )}

          <p className="text-body text-ink-7 mt-6 text-center">
            <Link href="/login" className="text-ink-12 font-semibold hover:underline">
              ← Ir pro login
            </Link>
          </p>
        </div>
      </div>
    </div>
  )
}
