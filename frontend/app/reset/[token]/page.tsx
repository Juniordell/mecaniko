'use client'

import { useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import Link from 'next/link'
import { resetPasswordWithToken } from '@/lib/api'
import { AuthPanel } from '@/components/auth/AuthPanel'
import { AuthForm, PasswordInput } from '@/components/primitives/Form'
import { FormField } from '@/components/primitives/FormField'
import { Icon } from '@/components/primitives/Icon'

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

    if (senha.length < 8) {
      setError('A senha precisa ter pelo menos 8 caracteres.')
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

  const loginLink = (
    <p className="text-body text-ink-7">
      <Link href="/login" className="text-ink-12 font-semibold hover:underline">
        ← Ir pro login
      </Link>
    </p>
  )

  return (
    <div className="auth">
      <AuthPanel />

      <div className="auth__form-wrap">
        {!done ? (
          <AuthForm
            title="Nova senha"
            subtitle="Escolha uma nova senha. Mínimo 8 caracteres."
            onSubmit={handleSubmit}
            error={error || undefined}
            submitLabel="Redefinir senha"
            loadingLabel="Redefinindo…"
            loading={loading}
            footer={loginLink}
          >
            <FormField label="Nova senha">
              <PasswordInput
                value={senha}
                onChange={(e) => setSenha(e.target.value)}
                placeholder="••••••••"
                autoComplete="new-password"
                minLength={8}
                required
                autoFocus
              />
            </FormField>

            <FormField label="Confirmar senha">
              <PasswordInput
                value={confirma}
                onChange={(e) => setConfirma(e.target.value)}
                placeholder="••••••••"
                autoComplete="new-password"
                minLength={8}
                required
              />
            </FormField>
          </AuthForm>
        ) : (
          <div className="auth__card">
            <h1 className="auth__title">Senha redefinida!</h1>
            <p className="auth__sub">Pronto. Redirecionando pro login…</p>
            <div className="flex items-center justify-center gap-2 text-body text-ink-9 py-4">
              <span className="text-green"><Icon name="check-circle" size={16} /></span>
              Tudo certo. Você já pode entrar com a nova senha.
            </div>
            <div className="mt-6 text-center">{loginLink}</div>
          </div>
        )}
      </div>
    </div>
  )
}
