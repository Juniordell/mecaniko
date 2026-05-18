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
              className="input"
            />
          </FormField>

          <FormField label="Email de trabalho">
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="zé@oficina.com.br"
              inputMode="email"
              autoComplete="email"
              autoCapitalize="none"
              className="input"
            />
          </FormField>

          <FormField
            label="Senha"
            hint="Use letras, números e ao menos um símbolo."
          >
            <PasswordInput
              value={senha}
              onChange={(e) => setSenha(e.target.value)}
              placeholder="Mínimo 8 caracteres"
              autoComplete="new-password"
            />
          </FormField>
        </AuthForm>
      </div>
    </div>
  )
}
