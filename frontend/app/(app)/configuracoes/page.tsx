'use client'

import { useEffect, useState } from 'react'
import {
  getMe,
  patchMe,
  changePassword,
  getMecanicos,
  criarMecanico,
  patchMecanico,
  OficinaMeResponse,
} from '@/lib/api'
import type { MecanicoResponse } from '@/lib/types'
import { Spinner } from '@/components/primitives/Spinner'

type Section = 'oficina' | 'fiscal' | 'equipe' | 'integracoes' | 'conta'

const SECTIONS: [Section, string][] = [
  ['oficina', 'Oficina'],
  ['fiscal', 'Fiscal e pagamento'],
  ['equipe', 'Equipe'],
  ['integracoes', 'Integrações'],
  ['conta', 'Conta'],
]

const INPUT = 'h-[38px] px-3 bg-surface border border-line rounded-md text-sm text-gunmetal placeholder:text-faint focus:outline-none focus:border-gunmetal focus:ring-[3px] focus:ring-gunmetal/6 transition-all w-full'
const LABEL = 'text-xs font-semibold text-gunmetal'
const SECTION_TITLE = 'text-[14px] font-semibold text-gunmetal'
const SECTION_SUB = 'text-[12px] text-mute mt-0.5'

function SaveRow({ saving, saved, error }: { saving: boolean; saved: boolean; error?: string }) {
  return (
    <div className="flex items-center gap-3 justify-end pt-3 border-t border-line-soft">
      {saved && <span className="text-[13px] text-green">Salvo!</span>}
      {error && <span className="text-[13px] text-red-500">{error}</span>}
      <button
        type="submit"
        disabled={saving}
        className="h-9 px-4 bg-gunmetal text-white text-[13px] font-semibold rounded-md hover:bg-black transition-colors disabled:opacity-50"
      >
        {saving ? 'Salvando…' : 'Salvar alterações'}
      </button>
    </div>
  )
}

// ─── Oficina tab ────────────────────────────────────────────────────────────

function OficinaTab({ me, onSaved }: { me: OficinaMeResponse; onSaved: (m: OficinaMeResponse) => void }) {
  const [nome, setNome] = useState(me.nome)
  const [cnpj, setCnpj] = useState(me.cnpj ?? '')
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [error, setError] = useState('')

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setSaving(true); setSaved(false); setError('')
    try {
      const updated = await patchMe({ nome, cnpj: cnpj || null })
      onSaved(updated)
      setSaved(true)
      setTimeout(() => setSaved(false), 3000)
    } catch (err) {
      setError(String(err))
    } finally {
      setSaving(false)
    }
  }

  return (
    <form onSubmit={submit} className="space-y-5">
      <div>
        <p className={SECTION_TITLE}>Dados da oficina</p>
        <p className={SECTION_SUB}>Aparecem no orçamento e nas mensagens ao cliente.</p>
      </div>
      <div className="flex flex-col gap-1.5">
        <label className={LABEL}>Nome da oficina</label>
        <input value={nome} onChange={e => setNome(e.target.value)} className={INPUT} required />
      </div>
      <div className="flex flex-col gap-1.5">
        <label className={LABEL}>CNPJ</label>
        <input value={cnpj} onChange={e => setCnpj(e.target.value)} placeholder="11.999.999/0001-00" className={INPUT} />
      </div>
      <SaveRow saving={saving} saved={saved} error={error} />
    </form>
  )
}

// ─── Fiscal e pagamento tab ──────────────────────────────────────────────────

const NFSE_OPTIONS = [
  { value: '', label: 'Não configurado' },
  { value: 'nota_carioca', label: 'Nota Carioca (RJ)' },
  { value: 'nfse_nacional', label: 'NFSe Nacional' },
  { value: 'betha', label: 'Betha Sistemas' },
  { value: 'elotech', label: 'Elotech' },
]

function FiscalTab({ me, onSaved }: { me: OficinaMeResponse; onSaved: (m: OficinaMeResponse) => void }) {
  const [pixKey, setPixKey] = useState(me.pix_key ?? '')
  const [nfse, setNfse] = useState(me.nfse_provider ?? '')
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [error, setError] = useState('')

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setSaving(true); setSaved(false); setError('')
    try {
      const updated = await patchMe({ pix_key: pixKey || null, nfse_provider: nfse || null })
      onSaved(updated)
      setSaved(true)
      setTimeout(() => setSaved(false), 3000)
    } catch (err) {
      setError(String(err))
    } finally {
      setSaving(false)
    }
  }

  return (
    <form onSubmit={submit} className="space-y-5">
      <div>
        <p className={SECTION_TITLE}>Pagamento</p>
        <p className={SECTION_SUB}>Chave Pix usada para gerar cobranças.</p>
      </div>
      <div className="flex flex-col gap-1.5">
        <label className={LABEL}>Chave Pix</label>
        <input value={pixKey} onChange={e => setPixKey(e.target.value)} placeholder="CPF, CNPJ, e-mail ou telefone" className={INPUT} />
        <span className="text-[11px] text-mute">CPF, CNPJ, e-mail, telefone ou chave aleatória.</span>
      </div>
      <hr className="border-line-soft" />
      <div>
        <p className={SECTION_TITLE}>Nota Fiscal de Serviço (NFSe)</p>
        <p className={SECTION_SUB}>Provedor para emissão automática de NFS-e.</p>
      </div>
      <div className="flex flex-col gap-1.5">
        <label className={LABEL}>Provedor NFSe</label>
        <select value={nfse} onChange={e => setNfse(e.target.value)} className={INPUT + ' cursor-pointer'}>
          {NFSE_OPTIONS.map(o => (
            <option key={o.value} value={o.value}>{o.label}</option>
          ))}
        </select>
      </div>
      <SaveRow saving={saving} saved={saved} error={error} />
    </form>
  )
}

// ─── Equipe tab ──────────────────────────────────────────────────────────────

function EquipeTab() {
  const [mecanicos, setMecanicos] = useState<MecanicoResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [newNome, setNewNome] = useState('')
  const [newEsp, setNewEsp] = useState('')
  const [adding, setAdding] = useState(false)
  const [editId, setEditId] = useState<string | null>(null)
  const [editNome, setEditNome] = useState('')
  const [editEsp, setEditEsp] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    getMecanicos().then(setMecanicos).finally(() => setLoading(false))
  }, [])

  async function add(e: React.FormEvent) {
    e.preventDefault()
    if (!newNome.trim()) return
    setAdding(true)
    try {
      const m = await criarMecanico({ nome: newNome.trim(), especialidade: newEsp.trim() || undefined })
      setMecanicos(prev => [...prev, m])
      setNewNome(''); setNewEsp(''); setShowForm(false)
    } finally {
      setAdding(false)
    }
  }

  async function saveEdit(id: string) {
    setSaving(true)
    try {
      const m = await patchMecanico(id, { nome: editNome.trim(), especialidade: editEsp.trim() || null })
      setMecanicos(prev => prev.map(x => x.id === id ? m : x))
      setEditId(null)
    } finally {
      setSaving(false)
    }
  }

  async function toggleAtivo(m: MecanicoResponse) {
    const updated = await patchMecanico(m.id, { ativo: !m.ativo })
    setMecanicos(prev => prev.map(x => x.id === m.id ? updated : x))
  }

  if (loading) return <div className="py-8 flex justify-center"><Spinner /></div>

  return (
    <div className="space-y-5">
      <div className="flex items-start justify-between">
        <div>
          <p className={SECTION_TITLE}>Mecânicos</p>
          <p className={SECTION_SUB}>{mecanicos.length} cadastrado{mecanicos.length !== 1 ? 's' : ''}</p>
        </div>
        <button
          onClick={() => setShowForm(v => !v)}
          className="h-8 px-3 bg-gunmetal text-white text-[12px] font-semibold rounded-md hover:bg-black transition-colors"
        >
          + Adicionar
        </button>
      </div>

      {showForm && (
        <form onSubmit={add} className="bg-surface-2 rounded-lg p-4 space-y-3 border border-line">
          <p className="text-[13px] font-semibold text-gunmetal">Novo mecânico</p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div className="flex flex-col gap-1.5">
              <label className={LABEL}>Nome *</label>
              <input value={newNome} onChange={e => setNewNome(e.target.value)} placeholder="Ex: João Silva" className={INPUT} required />
            </div>
            <div className="flex flex-col gap-1.5">
              <label className={LABEL}>Especialidade</label>
              <input value={newEsp} onChange={e => setNewEsp(e.target.value)} placeholder="Ex: Motor, Elétrica…" className={INPUT} />
            </div>
          </div>
          <div className="flex gap-2 justify-end">
            <button type="button" onClick={() => setShowForm(false)} className="h-8 px-3 text-[12px] text-mute hover:text-gunmetal rounded-md transition-colors">
              Cancelar
            </button>
            <button type="submit" disabled={adding} className="h-8 px-3 bg-gunmetal text-white text-[12px] font-semibold rounded-md hover:bg-black transition-colors disabled:opacity-50">
              {adding ? 'Adicionando…' : 'Adicionar'}
            </button>
          </div>
        </form>
      )}

      {mecanicos.length === 0 ? (
        <p className="text-[13px] text-mute text-center py-8">Nenhum mecânico cadastrado.</p>
      ) : (
        <div className="divide-y divide-line-soft">
          {mecanicos.map(m => (
            <div key={m.id} className="py-3">
              {editId === m.id ? (
                <div className="space-y-2">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                    <input value={editNome} onChange={e => setEditNome(e.target.value)} className={INPUT} placeholder="Nome" />
                    <input value={editEsp} onChange={e => setEditEsp(e.target.value)} className={INPUT} placeholder="Especialidade" />
                  </div>
                  <div className="flex gap-2 justify-end">
                    <button type="button" onClick={() => setEditId(null)} className="text-[12px] text-mute hover:text-gunmetal transition-colors px-2 py-1">Cancelar</button>
                    <button type="button" onClick={() => saveEdit(m.id)} disabled={saving} className="h-7 px-3 bg-gunmetal text-white text-[12px] font-semibold rounded-md hover:bg-black transition-colors disabled:opacity-50">
                      {saving ? 'Salvando…' : 'Salvar'}
                    </button>
                  </div>
                </div>
              ) : (
                <div className="flex items-center justify-between gap-3">
                  <div className="flex-1 min-w-0">
                    <p className={`text-[13px] font-medium ${m.ativo ? 'text-gunmetal' : 'text-mute line-through'}`}>{m.nome}</p>
                    {m.especialidade && <p className="text-[12px] text-mute">{m.especialidade}</p>}
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className={`text-[11px] font-medium px-2 py-0.5 rounded-full ${m.ativo ? 'bg-green-soft text-green' : 'bg-surface-2 text-mute'}`}>
                      {m.ativo ? 'Ativo' : 'Inativo'}
                    </span>
                    <button
                      type="button"
                      onClick={() => { setEditId(m.id); setEditNome(m.nome); setEditEsp(m.especialidade ?? '') }}
                      className="text-[12px] text-mute hover:text-gunmetal transition-colors px-1"
                    >
                      Editar
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleAtivo(m)}
                      className="text-[12px] text-mute hover:text-gunmetal transition-colors px-1"
                    >
                      {m.ativo ? 'Desativar' : 'Ativar'}
                    </button>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

// ─── Integrações tab ─────────────────────────────────────────────────────────

function IntegracoesTab({ me }: { me: OficinaMeResponse }) {
  const wppConfigured = !!me.whatsapp_from && me.whatsapp_from !== '+14155238886'

  return (
    <div className="space-y-6">
      <div>
        <p className={SECTION_TITLE}>WhatsApp</p>
        <p className={SECTION_SUB}>Envio de mensagens automáticas via Twilio.</p>
      </div>

      <div className="bg-surface-2 rounded-lg p-4 space-y-3 border border-line">
        <div className="flex items-center justify-between">
          <span className="text-[13px] font-medium text-gunmetal">Número remetente</span>
          <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${wppConfigured ? 'bg-green-soft text-green' : 'bg-amber-soft text-[#8A6F1A]'}`}>
            {wppConfigured ? 'Configurado' : 'Sandbox'}
          </span>
        </div>
        <p className="text-[13px] text-mute font-mono">{me.whatsapp_from ?? 'Não configurado'}</p>
        {!wppConfigured && (
          <p className="text-[12px] text-mute">
            Número sandbox do Twilio. Para produção, configure <code className="font-mono bg-surface px-1 rounded">TWILIO_WHATSAPP_FROM</code> no Railway com seu número aprovado.
          </p>
        )}
      </div>

      <div>
        <p className={SECTION_TITLE}>Variáveis de ambiente (Railway)</p>
        <p className={SECTION_SUB + ' mb-3'}>Configure estas variáveis no painel do Railway para habilitar integrações.</p>
        <div className="space-y-2">
          {[
            ['TWILIO_ACCOUNT_SID', 'SID da conta Twilio'],
            ['TWILIO_AUTH_TOKEN', 'Token de autenticação Twilio'],
            ['TWILIO_WHATSAPP_FROM', 'Número WhatsApp Business (ex: whatsapp:+551199999999)'],
            ['ANTHROPIC_API_KEY', 'Chave da API Anthropic (IA)'],
          ].map(([key, desc]) => (
            <div key={key} className="flex items-start gap-3 bg-surface-2 rounded-md px-3 py-2.5 border border-line">
              <code className="text-[12px] font-mono text-gunmetal shrink-0 mt-0.5">{key}</code>
              <span className="text-[12px] text-mute">{desc}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

// ─── Conta tab ───────────────────────────────────────────────────────────────

function ContaTab({ me, onSaved }: { me: OficinaMeResponse; onSaved: (m: OficinaMeResponse) => void }) {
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
    setSavingEmail(true); setSavedEmail(false); setEmailError('')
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
    if (novaSenha !== confirmar) { setPwdError('As senhas não coincidem'); return }
    setSavingPwd(true); setSavedPwd(false); setPwdError('')
    try {
      await changePassword({ senha_atual: senhaAtual, nova_senha: novaSenha })
      setSenhaAtual(''); setNovaSenha(''); setConfirmar('')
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
      {/* Email */}
      <form onSubmit={submitEmail} className="space-y-4">
        <div>
          <p className={SECTION_TITLE}>E-mail de acesso</p>
          <p className={SECTION_SUB}>Usado para login na plataforma.</p>
        </div>
        <div className="flex flex-col gap-1.5">
          <label className={LABEL}>E-mail</label>
          <input type="email" value={email} onChange={e => setEmail(e.target.value)} className={INPUT} required />
        </div>
        <SaveRow saving={savingEmail} saved={savedEmail} error={emailError} />
      </form>

      <hr className="border-line-soft" />

      {/* Password */}
      <form onSubmit={submitPassword} className="space-y-4">
        <div>
          <p className={SECTION_TITLE}>Alterar senha</p>
          <p className={SECTION_SUB}>Mínimo de 8 caracteres.</p>
        </div>
        <div className="flex flex-col gap-1.5">
          <label className={LABEL}>Senha atual</label>
          <input type="password" value={senhaAtual} onChange={e => setSenhaAtual(e.target.value)} className={INPUT} required />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="flex flex-col gap-1.5">
            <label className={LABEL}>Nova senha</label>
            <input type="password" value={novaSenha} onChange={e => setNovaSenha(e.target.value)} className={INPUT} required minLength={8} />
          </div>
          <div className="flex flex-col gap-1.5">
            <label className={LABEL}>Confirmar nova senha</label>
            <input type="password" value={confirmar} onChange={e => setConfirmar(e.target.value)} className={INPUT} required />
          </div>
        </div>
        <SaveRow saving={savingPwd} saved={savedPwd} error={pwdError} />
      </form>
    </div>
  )
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function ConfiguracoesPage() {
  const [section, setSection] = useState<Section>('oficina')
  const [me, setMe] = useState<OficinaMeResponse | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    getMe().then(setMe).finally(() => setLoading(false))
  }, [])

  if (loading) return <div className="p-8"><Spinner /></div>
  if (!me) return null

  return (
    <div className="p-4 md:p-7 max-w-4xl">
      <div className="mb-6">
        <h1 className="text-[22px] font-bold text-gunmetal tracking-tight">Configurações</h1>
        <p className="text-[13px] text-mute mt-1">Dados da oficina, equipe e integrações</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-[200px_1fr] gap-6">
        <div className="flex md:flex-col gap-1 overflow-x-auto md:overflow-visible">
          {SECTIONS.map(([k, l]) => (
            <button
              key={k}
              onClick={() => setSection(k)}
              className={`flex-shrink-0 md:flex-shrink text-left px-2.5 py-2 text-[13px] rounded-md transition-colors ${
                section === k
                  ? 'bg-surface-2 text-gunmetal font-semibold'
                  : 'text-body hover:bg-surface-2 hover:text-gunmetal font-medium'
              }`}
            >
              {l}
            </button>
          ))}
        </div>

        <div className="bg-surface border border-line rounded-lg p-6 md:p-7">
          {section === 'oficina' && <OficinaTab me={me} onSaved={setMe} />}
          {section === 'fiscal' && <FiscalTab me={me} onSaved={setMe} />}
          {section === 'equipe' && <EquipeTab />}
          {section === 'integracoes' && <IntegracoesTab me={me} />}
          {section === 'conta' && <ContaTab me={me} onSaved={setMe} />}
        </div>
      </div>
    </div>
  )
}
