'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { loginOficina } from '@/lib/api'
import { AuthPanel } from '@/components/auth/AuthPanel'
import { AuthForm, PasswordInput } from '@/components/primitives/Form'
import { FormField } from '@/components/primitives/FormField'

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
    } catch (err) {
      const status = (err as { status?: number })?.status
      if (status === 401) {
        setError('Email ou senha incorretos.')
      } else {
        setError('Não foi possível entrar agora. Verifique sua conexão e tente novamente.')
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="auth">
      <AuthPanel />

      <div className="auth__form-wrap">
        <AuthForm
          title="Entrar"
          subtitle="Bem-vindo de volta. Acesse sua oficina."
          onSubmit={handleSubmit}
          error={error || undefined}
          submitLabel="Entrar"
          loadingLabel="Entrando…"
          loading={loading}
          footer={
            <>
              <p className="text-caption text-ink-7">
                <Link href="/esqueci-senha" className="hover:text-ink-12 hover:underline">
                  Esqueci minha senha
                </Link>
              </p>
              <p className="text-body text-ink-7 mt-3">
                Não tem conta?{' '}
                <Link href="/cadastro" className="text-ink-12 font-semibold hover:underline">
                  Criar conta
                </Link>
              </p>
            </>
          }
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
              required
              className="input"
            />
          </FormField>

          <FormField label="Senha">
            <PasswordInput
              value={senha}
              onChange={(e) => setSenha(e.target.value)}
              placeholder="••••••••"
              autoComplete="current-password"
              required
            />
          </FormField>
        </AuthForm>
      </div>
    </div>
  )
}
