'use client'

import { useState } from 'react'
import Link from 'next/link'
import { forgotPassword } from '@/lib/api'
import { AuthPanel } from '@/components/auth/AuthPanel'
import { AuthForm } from '@/components/primitives/Form'
import { FormField } from '@/components/primitives/FormField'
import { Button } from '@/components/primitives/Button'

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

  const backLink = (
    <p className="text-body text-ink-7">
      <Link href="/login" className="text-ink-12 font-semibold hover:underline">
        ← Voltar pro login
      </Link>
    </p>
  )

  return (
    <div className="auth">
      <AuthPanel />

      <div className="auth__form-wrap">
        {!sent ? (
          <AuthForm
            title="Esqueci minha senha"
            subtitle="Digite o email da sua conta. Enviaremos um link para redefinir a senha."
            onSubmit={handleSubmit}
            error={error || undefined}
            submitLabel="Enviar link de redefinição"
            loadingLabel="Enviando…"
            loading={loading}
            submitDisabled={!email.trim()}
            footer={backLink}
          >
            <FormField label="Email">
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="ze@oficina.com.br"
                inputMode="email"
                autoComplete="email"
                autoCapitalize="none"
                className="input"
                required
                autoFocus
              />
            </FormField>
          </AuthForm>
        ) : (
          <div className="auth__card">
            <h1 className="auth__title">Esqueci minha senha</h1>
            <p className="auth__sub">
              Se o email estiver cadastrado, enviamos um link para redefinir a
              senha. Verifique sua caixa de entrada.
            </p>
            <div className="space-y-3.5">
              <div className="field__hint">
                O link expira em 1 hora. Se não receber em alguns minutos, confira
                a pasta de spam ou tente de novo.
              </div>
              <Button
                variant="ghost"
                size="lg"
                block
                onClick={() => {
                  setSent(false)
                  setEmail('')
                }}
              >
                Reenviar para outro email
              </Button>
            </div>
            <div className="mt-6 text-center">{backLink}</div>
          </div>
        )}
      </div>
    </div>
  )
}
