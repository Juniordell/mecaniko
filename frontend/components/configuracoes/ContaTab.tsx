'use client'

import { useState } from 'react'
import { changePassword, patchMe, type OficinaMeResponse } from '@/lib/api'
import { FieldGrid, PasswordInput } from '@/components/primitives/Form'
import { FormField } from '@/components/primitives/FormField'
import { SettingsSaveRow } from '@/components/configuracoes/SettingsSaveRow'

const SECTION_TITLE = 'text-section font-semibold text-ink-12'
const SECTION_SUB = 'text-caption text-ink-7 mt-0.5'

export function ContaTab({
  me,
  onSaved,
}: {
  me: OficinaMeResponse
  onSaved: (m: OficinaMeResponse) => void
}) {
  const [email, setEmail] = useState(me.email)
  const [savingEmail, setSavingEmail] = useState(false)
  const [savedEmail, setSavedEmail] = useState(false)
  const [emailError, setEmailError] = useState('')

  const [senhaAtual, setSenhaAtual] = useState('')
  const [novaSenha, setNovaSenha] = useState('')
  const [confirmar, setConfirmar] = useState('')
  const [savingPwd, setSavingPwd] = useState(false)
  const [savedPwd, setSavedPwd] = useState(false)
  const [pwdError, setPwdError] = useState('')

  async function submitEmail(e: React.FormEvent) {
    e.preventDefault()
    setSavingEmail(true)
    setSavedEmail(false)
    setEmailError('')
    try {
      const updated = await patchMe({ email })
      onSaved(updated)
      setSavedEmail(true)
      setTimeout(() => setSavedEmail(false), 3000)
    } catch (err) {
      setEmailError(String(err))
    } finally {
      setSavingEmail(false)
    }
  }

  async function submitPassword(e: React.FormEvent) {
    e.preventDefault()
    if (novaSenha !== confirmar) {
      setPwdError('As senhas não coincidem')
      return
    }
    setSavingPwd(true)
    setSavedPwd(false)
    setPwdError('')
    try {
      await changePassword({ senha_atual: senhaAtual, nova_senha: novaSenha })
      setSenhaAtual('')
      setNovaSenha('')
      setConfirmar('')
      setSavedPwd(true)
      setTimeout(() => setSavedPwd(false), 3000)
    } catch (err: unknown) {
      setPwdError(err instanceof Error ? err.message : String(err))
    } finally {
      setSavingPwd(false)
    }
  }

  return (
    <div className="space-y-8">
      <form onSubmit={submitEmail} className="space-y-4">
        <div>
          <p className={SECTION_TITLE}>E-mail de acesso</p>
          <p className={SECTION_SUB}>Usado para login na plataforma.</p>
        </div>
        <FormField label="E-mail">
          <input
            type="email"
            value={email}
            onChange={e => setEmail(e.target.value)}
            inputMode="email"
            autoComplete="email"
            autoCapitalize="none"
            className="input"
            required
          />
        </FormField>
        <SettingsSaveRow saving={savingEmail} saved={savedEmail} error={emailError} />
      </form>

      <hr className="border-line-soft" />

      <form onSubmit={submitPassword} className="space-y-4">
        <div>
          <p className={SECTION_TITLE}>Alterar senha</p>
          <p className={SECTION_SUB}>Mínimo de 8 caracteres.</p>
        </div>
        <FormField label="Senha atual">
          <PasswordInput
            value={senhaAtual}
            onChange={e => setSenhaAtual(e.target.value)}
            autoComplete="current-password"
            required
          />
        </FormField>
        <FieldGrid cols={2}>
          <FormField label="Nova senha">
            <PasswordInput
              value={novaSenha}
              onChange={e => setNovaSenha(e.target.value)}
              autoComplete="new-password"
              required
              minLength={8}
            />
          </FormField>
          <FormField label="Confirmar nova senha">
            <PasswordInput
              value={confirmar}
              onChange={e => setConfirmar(e.target.value)}
              autoComplete="new-password"
              required
            />
          </FormField>
        </FieldGrid>
        <SettingsSaveRow saving={savingPwd} saved={savedPwd} error={pwdError} />
      </form>
    </div>
  )
}
