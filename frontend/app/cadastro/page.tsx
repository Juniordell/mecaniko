'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { signupOficina } from '@/lib/api'
import { AuthPanel } from '@/components/auth/AuthPanel'
import { AuthForm, PasswordInput } from '@/components/primitives/Form'
import { FormField } from '@/components/primitives/FormField'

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
    if (senha.length < 8) {
      setError('A senha precisa ter ao menos 8 caracteres.')
      setLoading(false)
      return
    }
    try {
      const data = await signupOficina(nome, email, senha)
      localStorage.setItem('mecaniko_api_key', data.api_key)
      router.push('/os')
    } catch (err) {
      const status = (err as { status?: number })?.status
      if (status === 409) {
        setError('Este email já tem uma conta. Tente entrar.')
      } else if (status === 422) {
        setError('Confira os dados: email válido e senha de ao menos 8 caracteres.')
      } else {
        setError('Não foi possível criar a conta agora. Tente novamente em instantes.')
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
          title="Criar conta"
          subtitle="30 dias grátis. Sem cartão de crédito."
          onSubmit={handleSubmit}
          error={error || undefined}
          submitLabel="Criar conta gratuita"
          loadingLabel="Criando conta…"
          loading={loading}
          footer={
            <p className="text-body text-ink-7">
              Já tem conta?{' '}
              <Link href="/login" className="text-ink-12 font-semibold hover:underline">
                Entrar
              </Link>
            </p>
          }
        >
          <FormField label="Nome da oficina">
            <input
              type="text"
              value={nome}
              onChange={(e) => setNome(e.target.value)}
              placeholder="Oficina do Zé"
              required
              minLength={2}
              className="input"
            />
          </FormField>

          <FormField label="Email de trabalho">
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

          <FormField
            label="Senha"
            hint="Mínimo de 8 caracteres."
          >
            <PasswordInput
              value={senha}
              onChange={(e) => setSenha(e.target.value)}
              placeholder="Mínimo 8 caracteres"
              autoComplete="new-password"
              required
              minLength={8}
            />
          </FormField>
        </AuthForm>
      </div>
    </div>
  )
}
