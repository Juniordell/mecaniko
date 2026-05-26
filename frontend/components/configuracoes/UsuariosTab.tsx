'use client'

import { useEffect, useState } from 'react'
import {
  adicionarMembro,
  atualizarUsuario,
  criarMecanico,
  criarUsuario,
  deletarUsuario,
  getMecanicos,
  listarMembros,
  listarUsuarios,
  regenerarChaveUsuario,
  removerMembro,
  resetarSenhaUsuario,
  type MemberEntry,
  type OficinaMeResponse,
  type UserRole,
  type UsuarioResponse,
} from '@/lib/api'
import type { MecanicoResponse } from '@/lib/types'
import { useConfirm } from '@/components/primitives/Confirm'
import { EmptyState, EmptyIcon } from '@/components/primitives/EmptyState'
import { Modal } from '@/components/primitives/Modal'
import { SkeletonTable } from '@/components/primitives/Skeleton'
import { useToast } from '@/components/primitives/Toast'

const SECTION_TITLE = 'text-section font-semibold text-ink-12'
const SECTION_SUB = 'text-caption text-ink-7 mt-0.5'

const ROLE_LABELS: Record<string, string> = {
  admin: 'Administrador',
  gerente: 'Gerente',
  recepcao: 'Recepção',
  mecanico: 'Mecânico',
}

export function UsuariosTab({ me }: { me: OficinaMeResponse }) {
  const confirm = useConfirm()
  const toast = useToast()
  const [users, setUsers] = useState<UsuarioResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [showInvite, setShowInvite] = useState(false)
  const [nome, setNome] = useState('')
  const [email, setEmail] = useState('')
  const [senha, setSenha] = useState('')
  const [role, setRole] = useState<UserRole>('mecanico')
  const [especialidade, setEspecialidade] = useState('')
  const [comissaoPct, setComissaoPct] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [createdKey, setCreatedKey] = useState<string | null>(null)
  const [mecByNome, setMecByNome] = useState<Record<string, MecanicoResponse>>({})
  const [resetTarget, setResetTarget] = useState<UsuarioResponse | null>(null)
  const [guests, setGuests] = useState<MemberEntry[]>([])
  const [showAddGuest, setShowAddGuest] = useState(false)

  const isAdmin = me.user_role === 'admin'

  async function refresh() {
    setLoading(true)
    try {
      const [list, members, mecanicos] = await Promise.all([
        listarUsuarios(),
        listarMembros(),
        getMecanicos().catch(() => [] as MecanicoResponse[]),
      ])
      setUsers(list)
      setGuests(members.filter((m) => !m.is_primary))

      const byNome: Record<string, MecanicoResponse> = {}
      for (const mec of mecanicos) {
        if (mec.nome) byNome[mec.nome.trim().toLowerCase()] = mec
      }
      setMecByNome(byNome)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (isAdmin) void refresh()
    else setLoading(false)
  }, [isAdmin])

  async function revokeGuest(g: MemberEntry) {
    const ok = await confirm({
      title: 'Remover membro',
      message: `Remover ${g.nome} desta oficina? O acesso à oficina original deste usuário não muda.`,
      confirmLabel: 'Remover',
      variant: 'danger',
    })
    if (!ok) return

    try {
      await removerMembro(g.user_id)
      toast.success('Membro removido')
      await refresh()
    } catch (e) {
      toast.error('Falha ao remover', e instanceof Error ? e.message : undefined)
    }
  }

  if (!isAdmin) {
    return (
      <div className="text-body text-ink-7">
        Apenas administradores podem gerenciar usuários.
      </div>
    )
  }

  async function handleInvite(e: React.FormEvent) {
    e.preventDefault()
    setBusy(true)
    setError(null)

    try {
      const created = await criarUsuario({ nome, email, senha, role })
      setCreatedKey(created.api_key)

      if (role === 'mecanico') {
        try {
          const pct = comissaoPct.trim() ? Number(comissaoPct) : null
          await criarMecanico({
            nome: nome.trim(),
            especialidade: especialidade.trim() || undefined,
            comissao_pct: pct !== null && Number.isFinite(pct) ? pct : null,
          })
        } catch (mecErr: unknown) {
          const mecMessage = mecErr instanceof Error ? mecErr.message : String(mecErr)
          toast.error('Usuário criado, mas falha ao registrar mecânico', mecMessage)
        }
      }

      setNome('')
      setEmail('')
      setSenha('')
      setRole('mecanico')
      setEspecialidade('')
      setComissaoPct('')
      setShowInvite(false)
      await refresh()
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Falha ao criar usuário'
      setError(message)
    } finally {
      setBusy(false)
    }
  }

  async function toggleAtivo(u: UsuarioResponse) {
    await atualizarUsuario(u.id, { ativo: !u.ativo })
    await refresh()
  }

  async function changeRole(u: UsuarioResponse, novo: UserRole) {
    await atualizarUsuario(u.id, { role: novo })
    await refresh()
  }

  async function regen(u: UsuarioResponse) {
    const ok = await confirm({
      title: 'Gerar nova chave',
      message: `A chave atual de ${u.nome} deixará de funcionar e o usuário precisará fazer login novamente.`,
      confirmLabel: 'Gerar nova chave',
      variant: 'danger',
    })
    if (!ok) return

    const r = await regenerarChaveUsuario(u.id)
    setCreatedKey(r.api_key)
    toast.success('Nova chave gerada')
    await refresh()
  }

  async function remove(u: UsuarioResponse) {
    const ok = await confirm({
      title: 'Excluir usuário',
      message: `Excluir ${u.nome}? Essa ação não pode ser desfeita.`,
      confirmLabel: 'Excluir',
      variant: 'danger',
    })
    if (!ok) return

    await deletarUsuario(u.id)
    toast.success('Usuário excluído')
    await refresh()
  }

  return (
    <div className="space-y-5">
      <div className="flex items-start justify-between gap-4">
        <div>
          <div className={SECTION_TITLE}>Equipe</div>
          <div className={SECTION_SUB}>
            Cada pessoa com login no Mecaniko. Mecânicos podem ter comissão e
            especialidade configuradas no cadastro — eles aparecem no dropdown
            ao atribuir uma OS.
          </div>
        </div>
        <button
          type="button"
          onClick={() => {
            setShowInvite(!showInvite)
            setCreatedKey(null)
            setError(null)
          }}
          className={showInvite ? 'btn btn--ghost btn--sm shrink-0' : 'btn btn--primary btn--sm shrink-0'}
        >
          {showInvite ? 'Cancelar' : '+ Convidar usuário'}
        </button>
      </div>

      {createdKey && (
        <div className="bg-accent-soft border border-accent/30 rounded-md p-3 text-caption">
          <div className="font-semibold text-accent-deep mb-1">
            Chave gerada — anote agora, não será exibida novamente:
          </div>
          <code className="block text-micro font-mono break-all bg-white border border-accent/40 rounded p-2 text-accent-deep">
            {createdKey}
          </code>
          <button
            type="button"
            onClick={() => setCreatedKey(null)}
            className="mt-2 text-accent-deep underline"
          >
            Já anotei, ocultar
          </button>
        </div>
      )}

      {showInvite && (
        <form
          onSubmit={handleInvite}
          className="bg-surface-2 border border-line rounded-md p-4 space-y-3"
        >
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label className="field__label">Nome</label>
              <input
                className="input"
                value={nome}
                onChange={(e) => setNome(e.target.value)}
                required
                minLength={2}
              />
            </div>
            <div>
              <label className="field__label">Email</label>
              <input
                className="input"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                inputMode="email"
                autoComplete="email"
                autoCapitalize="none"
                required
              />
            </div>
            <div>
              <label className="field__label">Senha temporária</label>
              <input
                className="input"
                type="text"
                value={senha}
                onChange={(e) => setSenha(e.target.value)}
                required
                minLength={6}
              />
            </div>
            <div>
              <label className="field__label">Papel</label>
              <select
                className="input"
                value={role}
                onChange={(e) => setRole(e.target.value as UserRole)}
              >
                <option value="mecanico">Mecânico</option>
                <option value="recepcao">Recepção</option>
                <option value="gerente">Gerente</option>
                <option value="admin">Administrador</option>
              </select>
            </div>
          </div>
          {role === 'mecanico' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2 border-t border-line-soft">
              <div>
                <label className="field__label">
                  Especialidade <span className="text-ink-7 font-normal">(opcional)</span>
                </label>
                <input
                  className="input"
                  value={especialidade}
                  onChange={(e) => setEspecialidade(e.target.value)}
                  placeholder="Motor, freios, elétrica…"
                />
              </div>
              <div>
                <label className="field__label">
                  Comissão % <span className="text-ink-7 font-normal">(opcional)</span>
                </label>
                <input
                  className="input"
                  type="number"
                  inputMode="decimal"
                  min="0"
                  max="100"
                  step="0.5"
                  value={comissaoPct}
                  onChange={(e) => setComissaoPct(e.target.value)}
                  placeholder="Ex: 15"
                />
                <p className="text-micro text-ink-7 mt-1">
                  Aparece no dropdown da OS para atribuir mão de obra.
                </p>
              </div>
            </div>
          )}
          {error && <div className="text-caption text-red" role="alert" aria-live="polite">{error}</div>}
          <div className="flex justify-end">
            <button
              type="submit"
              disabled={busy}
              className="h-control-lg px-4 bg-ink-12 text-white text-body font-semibold rounded-md hover:bg-ink-12 disabled:opacity-50"
            >
              {busy ? 'Criando…' : 'Criar usuário'}
            </button>
          </div>
        </form>
      )}

      {loading ? (
        <SkeletonTable rows={3} cols={5} />
      ) : users.length === 0 ? (
        <EmptyState
          icon={EmptyIcon.users}
          title="Você é o único usuário"
          description="Convide sua equipe pra que cada pessoa tenha login próprio e o histórico mostre quem fez o quê."
          inline
          action={
            <button
              type="button"
              onClick={() => setShowInvite(true)}
              className="btn btn--primary btn--sm"
            >
              Convidar primeiro usuário
            </button>
          }
        />
      ) : (
        <div className="border border-line rounded-mk-lg overflow-hidden bg-surface shadow-xs">
          <table className="w-full text-body">
            <thead className="bg-surface-2 text-micro uppercase text-ink-7">
              <tr>
                <th className="text-left px-4 py-2.5 font-semibold">Nome</th>
                <th className="text-left px-4 py-2.5 font-semibold hidden md:table-cell">Email</th>
                <th className="text-left px-4 py-2.5 font-semibold">Papel</th>
                <th className="text-left px-4 py-2.5 font-semibold">Status</th>
                <th className="text-right px-4 py-2.5 font-semibold">Ações</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id} className="border-t border-line-soft hover:bg-ink-1/40 transition-colors">
                  <td className="px-4 py-3 align-middle">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className={`avatar avatar--sm ${u.ativo ? 't-1' : 't-1 opacity-50'}`}>
                        {(u.nome.split(' ').filter(Boolean).map(p => p[0]).slice(0, 2).join('') || '?').toUpperCase()}
                      </span>
                      <div className="min-w-0">
                        <div className="font-semibold text-ink-12 truncate">{u.nome}</div>
                        <div className="text-micro text-ink-7 truncate md:hidden">{u.email}</div>
                        {(() => {
                          const mec = mecByNome[u.nome.trim().toLowerCase()]
                          if (!mec) return null
                          const bits: string[] = []
                          if (mec.especialidade) bits.push(mec.especialidade)
                          if (mec.comissao_pct !== null && mec.comissao_pct !== undefined) {
                            bits.push(`${mec.comissao_pct}%`)
                          }
                          if (!bits.length) return null
                          return (
                            <div className="text-micro text-ink-7 truncate">{bits.join(' · ')}</div>
                          )
                        })()}
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-ink-9 align-middle hidden md:table-cell">
                    <span className="truncate inline-block max-w-[220px]">{u.email}</span>
                  </td>
                  <td className="px-4 py-3 align-middle">
                    <select
                      className="h-control-sm px-2 bg-surface border border-line rounded-md text-caption font-medium text-ink-11 focus:outline-none focus:border-ink-9 cursor-pointer"
                      value={u.role}
                      onChange={(e) => changeRole(u, e.target.value as UserRole)}
                    >
                      <option value="mecanico">{ROLE_LABELS.mecanico}</option>
                      <option value="recepcao">{ROLE_LABELS.recepcao}</option>
                      <option value="gerente">{ROLE_LABELS.gerente}</option>
                      <option value="admin">{ROLE_LABELS.admin}</option>
                    </select>
                  </td>
                  <td className="px-4 py-3 align-middle">
                    <span className={`badge ${u.ativo ? 'badge--done' : 'badge--draft'}`}>
                      {u.ativo ? 'Ativo' : 'Inativo'}
                    </span>
                  </td>
                  <td className="px-4 py-3 align-middle text-right">
                    <div className="inline-flex items-center gap-1 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => toggleAtivo(u)}
                        className="h-control-sm px-2.5 text-micro font-medium text-ink-9 rounded-md border border-line bg-surface hover:border-ink-9 hover:text-ink-12 transition-colors"
                        title={u.ativo ? 'Desativar acesso' : 'Reativar acesso'}
                      >
                        {u.ativo ? 'Desativar' : 'Ativar'}
                      </button>
                      <button
                        type="button"
                        onClick={() => regen(u)}
                        className="h-control-sm px-2.5 text-micro font-medium text-ink-9 rounded-md border border-line bg-surface hover:border-ink-9 hover:text-ink-12 transition-colors"
                        title="Gerar nova chave de API"
                      >
                        Nova chave
                      </button>
                      <button
                        type="button"
                        onClick={() => setResetTarget(u)}
                        className="h-control-sm px-2.5 text-micro font-medium text-ink-9 rounded-md border border-line bg-surface hover:border-ink-9 hover:text-ink-12 transition-colors"
                        title={`Definir nova senha para ${u.nome}`}
                      >
                        Definir senha
                      </button>
                      <button
                        type="button"
                        onClick={() => remove(u)}
                        className="h-control-sm w-control-sm text-ink-7 rounded-md hover:bg-red-soft hover:text-red border border-transparent hover:border-red-deep/20 transition-colors flex items-center justify-center"
                        title={`Excluir ${u.nome}`}
                        aria-label={`Excluir ${u.nome}`}
                      >
                        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M3 6h18" />
                          <path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                          <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
                          <path d="M10 11v6M14 11v6" />
                        </svg>
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div className="pt-4 mt-2 border-t border-line">
        <div className="flex items-start justify-between gap-4 mb-3">
          <div>
            <div className={SECTION_TITLE}>Convidados de outras oficinas</div>
            <div className={SECTION_SUB}>
              Adicione um usuário que já tem conta em outra oficina. A senha e
              o login originais dele continuam valendo — você só dá acesso a
              esta oficina aqui.
            </div>
          </div>
          <button
            type="button"
            onClick={() => setShowAddGuest(true)}
            className="btn btn--ghost btn--sm shrink-0"
          >
            + Adicionar membro
          </button>
        </div>

        {guests.length === 0 ? (
          <p className="text-caption text-ink-7">
            Nenhum convidado. Use o botão acima para dar acesso a um usuário
            que já trabalha em outra oficina.
          </p>
        ) : (
          <div className="rounded-lg border border-line bg-surface overflow-hidden">
            <table className="w-full text-caption">
              <thead className="bg-surface-2 text-ink-7 text-meta uppercase">
                <tr>
                  <th className="px-4 py-2.5 text-left font-semibold">Nome</th>
                  <th className="px-4 py-2.5 text-left font-semibold hidden md:table-cell">Email</th>
                  <th className="px-4 py-2.5 text-left font-semibold">Papel</th>
                  <th className="px-4 py-2.5 text-right font-semibold"></th>
                </tr>
              </thead>
              <tbody>
                {guests.map((g) => (
                  <tr key={g.user_id} className="border-t border-line-soft">
                    <td className="px-4 py-3 align-middle">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="avatar avatar--sm t-3">
                          {(g.nome.split(' ').filter(Boolean).map(p => p[0]).slice(0, 2).join('') || '?').toUpperCase()}
                        </span>
                        <div className="min-w-0">
                          <div className="font-semibold text-ink-12 truncate">{g.nome}</div>
                          <div className="text-micro text-ink-7 truncate md:hidden">{g.email}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-ink-9 align-middle hidden md:table-cell">
                      <span className="truncate inline-block max-w-[220px]">{g.email}</span>
                    </td>
                    <td className="px-4 py-3 align-middle text-ink-11">
                      {ROLE_LABELS[g.role] ?? g.role}
                    </td>
                    <td className="px-4 py-3 align-middle text-right">
                      <button
                        type="button"
                        onClick={() => revokeGuest(g)}
                        className="h-control-sm px-2.5 text-micro font-medium text-ink-9 rounded-md border border-line bg-surface hover:border-red hover:text-red transition-colors"
                        title={`Remover ${g.nome}`}
                      >
                        Remover
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <ResetPasswordModal
        target={resetTarget}
        onClose={() => setResetTarget(null)}
        onDone={() => {
          setResetTarget(null)
          toast.success('Senha redefinida')
        }}
      />

      <AddGuestModal
        open={showAddGuest}
        onClose={() => setShowAddGuest(false)}
        onAdded={() => {
          setShowAddGuest(false)
          toast.success('Membro adicionado')
          void refresh()
        }}
      />
    </div>
  )
}

function AddGuestModal({
  open,
  onClose,
  onAdded,
}: {
  open: boolean
  onClose: () => void
  onAdded: () => void
}) {
  const [email, setEmail] = useState('')
  const [role, setRole] = useState<UserRole>('mecanico')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState<string | null>(null)

  useEffect(() => {
    if (!open) return
    setEmail('')
    setRole('mecanico')
    setErr(null)
  }, [open])

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setBusy(true)
    setErr(null)

    try {
      await adicionarMembro({ email: email.trim().toLowerCase(), role })
      onAdded()
    } catch (e: unknown) {
      setErr(e instanceof Error ? e.message : String(e))
    } finally {
      setBusy(false)
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Adicionar membro"
      subtitle="O email precisa pertencer a um usuário já cadastrado em outra oficina. Ele continua usando a mesma senha — você só está dando acesso a esta oficina."
      size="sm"
    >
      <form onSubmit={submit} className="space-y-4">
        <div className="flex flex-col gap-1.5">
          <label className="text-xs font-semibold text-ink-12">Email do usuário</label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="joao@oficinatal.com.br"
            inputMode="email"
            autoComplete="off"
            autoCapitalize="none"
            autoFocus
            required
            className="h-control-lg px-3 bg-surface border border-line rounded-md text-sm text-ink-12 placeholder:text-ink-7 focus:outline-none focus:border-ink-12 focus:ring-2 focus:ring-ink-12/10 transition-all w-full"
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <label className="text-xs font-semibold text-ink-12">Papel</label>
          <select
            value={role}
            onChange={(e) => setRole(e.target.value as UserRole)}
            className="h-control-lg px-3 bg-surface border border-line rounded-md text-sm text-ink-12 focus:outline-none focus:border-ink-12 focus:ring-2 focus:ring-ink-12/10 transition-all w-full"
          >
            <option value="mecanico">{ROLE_LABELS.mecanico}</option>
            <option value="recepcao">{ROLE_LABELS.recepcao}</option>
            <option value="gerente">{ROLE_LABELS.gerente}</option>
            <option value="admin">{ROLE_LABELS.admin}</option>
          </select>
        </div>
        {err && (
          <p className="text-caption text-red" role="alert" aria-live="polite">
            {err}
          </p>
        )}
        <div className="flex justify-end gap-2 pt-2 border-t border-line-soft">
          <button
            type="button"
            onClick={onClose}
            className="h-control-touch md:h-control px-3 border border-line bg-surface text-caption font-medium text-ink-12 rounded-md hover:border-ink-12 transition-colors"
          >
            Cancelar
          </button>
          <button
            type="submit"
            disabled={busy}
            className="h-control-touch md:h-control px-3 bg-ink-12 text-white text-caption font-semibold rounded-md hover:bg-ink-12 transition-colors disabled:opacity-50"
          >
            {busy ? 'Adicionando…' : 'Adicionar membro'}
          </button>
        </div>
      </form>
    </Modal>
  )
}

function ResetPasswordModal({
  target,
  onClose,
  onDone,
}: {
  target: UsuarioResponse | null
  onClose: () => void
  onDone: () => void
}) {
  const [senha, setSenha] = useState('')
  const [confirma, setConfirma] = useState('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState<string | null>(null)

  useEffect(() => {
    setSenha('')
    setConfirma('')
    setErr(null)
  }, [target?.id])

  if (!target) return null

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    if (senha.length < 6) {
      setErr('Mínimo de 6 caracteres.')
      return
    }
    if (senha !== confirma) {
      setErr('As senhas não conferem.')
      return
    }

    setBusy(true)
    setErr(null)
    try {
      await resetarSenhaUsuario(target!.id, senha)
      onDone()
    } catch (e: unknown) {
      setErr(e instanceof Error ? e.message : String(e))
    } finally {
      setBusy(false)
    }
  }

  return (
    <Modal
      open={!!target}
      onClose={onClose}
      title="Definir nova senha"
      subtitle={`Define a senha de ${target.nome}. O usuário precisará usá-la no próximo login.`}
      size="sm"
    >
      <form onSubmit={submit} className="space-y-4">
        <div className="flex flex-col gap-1.5">
          <label className="text-xs font-semibold text-ink-12">Nova senha</label>
          <input
            type="password"
            value={senha}
            onChange={(e) => setSenha(e.target.value)}
            autoComplete="new-password"
            autoFocus
            minLength={6}
            required
            className="h-control-lg px-3 bg-surface border border-line rounded-md text-sm text-ink-12 placeholder:text-ink-7 focus:outline-none focus:border-ink-12 focus:ring-2 focus:ring-ink-12/10 transition-all w-full"
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <label className="text-xs font-semibold text-ink-12">Confirmar nova senha</label>
          <input
            type="password"
            value={confirma}
            onChange={(e) => setConfirma(e.target.value)}
            autoComplete="new-password"
            minLength={6}
            required
            className="h-control-lg px-3 bg-surface border border-line rounded-md text-sm text-ink-12 placeholder:text-ink-7 focus:outline-none focus:border-ink-12 focus:ring-2 focus:ring-ink-12/10 transition-all w-full"
          />
        </div>
        {err && (
          <p className="text-caption text-red" role="alert" aria-live="polite">
            {err}
          </p>
        )}
        <div className="flex justify-end gap-2 pt-2 border-t border-line-soft">
          <button
            type="button"
            onClick={onClose}
            className="h-control-touch md:h-control px-3 border border-line bg-surface text-caption font-medium text-ink-12 rounded-md hover:border-ink-12 transition-colors"
          >
            Cancelar
          </button>
          <button
            type="submit"
            disabled={busy}
            className="h-control-touch md:h-control px-3 bg-ink-12 text-white text-caption font-semibold rounded-md hover:bg-ink-12 transition-colors disabled:opacity-50"
          >
            {busy ? 'Salvando…' : 'Definir senha'}
          </button>
        </div>
      </form>
    </Modal>
  )
}
