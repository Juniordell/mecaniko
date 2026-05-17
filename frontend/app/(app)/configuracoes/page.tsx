'use client'

import { useEffect, useState } from 'react'
import {
  getMe,
  patchMe,
  changePassword,
  getMecanicos,
  criarMecanico,
  patchMecanico,
  getFornecedores,
  criarFornecedor,
  patchFornecedor,
  getIntegrationsStatus,
  testWhatsApp,
  testNFSe,
  uploadLogo,
  deleteLogo,
  OficinaMeResponse,
  IntegrationsStatus,
} from '@/lib/api'
import type { MecanicoResponse, Fornecedor } from '@/lib/types'
import {
  SkeletonForm,
  SkeletonEquipe,
  SkeletonTable,
  SkeletonIntegrations,
} from '@/components/primitives/Skeleton'
import { EmptyState, EmptyIcon } from '@/components/primitives/EmptyState'
import { fmtDateBR } from '@/components/primitives/Design'
import { useConfirm } from '@/components/primitives/Confirm'
import { Modal } from '@/components/primitives/Modal'
import { useToast } from '@/components/primitives/Toast'

type Section = 'oficina' | 'fiscal' | 'equipe' | 'fornecedores' | 'integracoes' | 'conta' | 'atividade'

// "Equipe" is the unified team management tab: it handles user accounts
// (login, role, password) AND, for role=mecânico users, the optional
// especialidade + comissão fields that previously lived in a separate
// Mecânicos tab. The backend still has two tables (usuarios + mecanicos)
// because MecanicoSelect on OS detail reads from `mecanicos` directly —
// the UI just creates both rows in lockstep when admin adds a mecânico
// user. Mecânicos table data without paired users becomes invisible to
// the UI; future cleanup can migrate especialidade+comissão onto usuarios.
const SECTIONS: [Section, string][] = [
  ['oficina', 'Oficina'],
  ['fiscal', 'Fiscal e pagamento'],
  ['equipe', 'Equipe'],
  ['fornecedores', 'Fornecedores'],
  ['integracoes', 'Integrações'],
  ['atividade', 'Atividade'],
  ['conta', 'Conta'],
]

// Design-rewrite Phase 4: the local INPUT/LABEL fork was replaced by the
// canonical `.input` / `.field__label` design-system classes (the same
// ones FormField emits). SECTION_TITLE kept — it's a heading, not a fork.
const SECTION_TITLE = 'text-section font-semibold text-ink-12'
const SECTION_SUB = 'text-caption text-ink-7 mt-0.5'

function SaveRow({ saving, saved, error }: { saving: boolean; saved: boolean; error?: string }) {
  return (
    <div className="flex items-center gap-3 justify-end pt-3 border-t border-line-soft">
      {saved && <span className="text-body text-green">Salvo!</span>}
      {error && <span className="text-body text-red" role="alert" aria-live="polite">{error}</span>}
      <button
        type="submit"
        disabled={saving}
        className="h-control-lg px-4 bg-ink-12 text-white text-body font-semibold rounded-md hover:bg-ink-12 transition-colors disabled:opacity-50"
      >
        {saving ? 'Salvando…' : 'Salvar alterações'}
      </button>
    </div>
  )
}

// ─── Oficina tab ────────────────────────────────────────────────────────────

const DIA_LABELS: Array<[string, string]> = [
  ['1', 'Seg'],
  ['2', 'Ter'],
  ['3', 'Qua'],
  ['4', 'Qui'],
  ['5', 'Sex'],
  ['6', 'Sáb'],
  ['7', 'Dom'],
]

function LogoBlock({
  me,
  onUpdated,
}: {
  me: OficinaMeResponse
  onUpdated: (m: OficinaMeResponse) => void
}) {
  const confirm = useConfirm()
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState<string | null>(null)

  async function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    setBusy(true)
    setErr(null)
    try {
      const updated = await uploadLogo(file)
      onUpdated(updated)
    } catch (error) {
      setErr(error instanceof Error ? error.message : 'Falha ao subir logo')
    } finally {
      setBusy(false)
      e.target.value = ''
    }
  }

  async function handleRemove() {
    const ok = await confirm({
      title: 'Remover logo',
      message: 'O logo será retirado do PDF de orçamentos e dos recibos. Você pode subir um novo a qualquer momento.',
      confirmLabel: 'Remover',
      variant: 'danger',
    })
    if (!ok) return
    setBusy(true)
    setErr(null)
    try {
      const updated = await deleteLogo()
      onUpdated(updated)
    } catch (error) {
      setErr(error instanceof Error ? error.message : 'Falha ao remover logo')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div>
      <p className={SECTION_TITLE}>Logo</p>
      <p className={SECTION_SUB}>
        Aparece no orçamento (PDF), recibo, e na página de aprovação que o
        cliente vê. Use PNG ou JPG quadrado, fundo claro de preferência. Máx 1 MB.
      </p>

      <div className="flex items-center gap-4 mt-3">
        <div className="w-20 h-20 rounded-mk-md border border-line bg-surface flex items-center justify-center overflow-hidden shrink-0">
          {me.logo_url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={me.logo_url}
              alt={`Logo ${me.nome}`}
              className="max-w-full max-h-full object-contain"
            />
          ) : (
            <span className="text-meta text-ink-7">sem logo</span>
          )}
        </div>

        <div className="flex flex-col gap-2">
          <label
            htmlFor="logo-upload"
            className={
              'btn btn--ghost btn--sm cursor-pointer ' + (busy ? 'opacity-50' : '')
            }
          >
            {busy ? 'Enviando…' : me.logo_url ? 'Trocar logo' : 'Enviar logo'}
            <input
              id="logo-upload"
              type="file"
              accept="image/png,image/jpeg,image/webp"
              className="hidden"
              onChange={handleFile}
              disabled={busy}
            />
          </label>
          {me.logo_url && (
            <button
              type="button"
              onClick={handleRemove}
              disabled={busy}
              className="text-micro text-ink-7 hover:text-red text-left"
            >
              Remover
            </button>
          )}
        </div>
      </div>

      {err && <p className="field__error mt-2">{err}</p>}
    </div>
  )
}

function OficinaTab({ me, onSaved }: { me: OficinaMeResponse; onSaved: (m: OficinaMeResponse) => void }) {
  const [nome, setNome] = useState(me.nome)
  const [cnpj, setCnpj] = useState(me.cnpj ?? '')
  const [endereco, setEndereco] = useState(me.endereco ?? '')
  const [cidade, setCidade] = useState(me.cidade ?? '')
  const [estado, setEstado] = useState(me.estado ?? '')
  const [cep, setCep] = useState(me.cep ?? '')
  const [horarioInicio, setHorarioInicio] = useState(me.horario_inicio ?? '08:00')
  const [horarioFim, setHorarioFim] = useState(me.horario_fim ?? '18:00')
  const [diasSet, setDiasSet] = useState<Set<string>>(
    new Set((me.dias_funcionamento ?? '1,2,3,4,5,6').split(',').map((d) => d.trim()).filter(Boolean)),
  )
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [error, setError] = useState('')

  const toggleDia = (d: string) => {
    setDiasSet((prev) => {
      const next = new Set(prev)
      if (next.has(d)) next.delete(d)
      else next.add(d)
      return next
    })
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setSaving(true); setSaved(false); setError('')
    try {
      const dias = Array.from(diasSet).sort().join(',')
      const updated = await patchMe({
        nome,
        cnpj: cnpj || null,
        endereco: endereco || null,
        cidade: cidade || null,
        estado: estado ? estado.toUpperCase() : null,
        cep: cep || null,
        horario_inicio: horarioInicio || null,
        horario_fim: horarioFim || null,
        dias_funcionamento: dias || null,
      })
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
      <LogoBlock me={me} onUpdated={onSaved} />

      <hr className="border-line-soft" />

      <div>
        <p className={SECTION_TITLE}>Dados da oficina</p>
        <p className={SECTION_SUB}>Aparecem no orçamento e nas mensagens ao cliente.</p>
      </div>
      <div className="flex flex-col gap-1.5">
        <label className="field__label">Nome da oficina</label>
        <input value={nome} onChange={e => setNome(e.target.value)} className="input" required />
      </div>
      <div className="flex flex-col gap-1.5">
        <label className="field__label">CNPJ</label>
        <input
          value={cnpj}
          onChange={e => setCnpj(e.target.value)}
          placeholder="11.999.999/0001-00"
          inputMode="numeric"
          autoComplete="off"
          className="input"
        />
      </div>

      <hr className="border-line-soft" />

      <div>
        <p className={SECTION_TITLE}>Endereço</p>
        <p className={SECTION_SUB}>Usado em recibos, NFS-e e templates de WhatsApp.</p>
      </div>
      <div className="flex flex-col gap-1.5">
        <label className="field__label">Logradouro e número</label>
        <input value={endereco} onChange={e => setEndereco(e.target.value)} placeholder="Rua das Pedras, 123 — Centro" className="input" />
      </div>
      <div className="grid grid-cols-1 md:grid-cols-[2fr_1fr_1fr] gap-3">
        <div className="flex flex-col gap-1.5">
          <label className="field__label">Cidade</label>
          <input
            value={cidade}
            onChange={e => setCidade(e.target.value)}
            placeholder="Porto Alegre"
            autoComplete="address-level2"
            className="input"
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <label className="field__label">UF</label>
          <input
            value={estado}
            onChange={e => setEstado(e.target.value.toUpperCase().slice(0, 2))}
            placeholder="RS"
            maxLength={2}
            autoComplete="address-level1"
            className="input uppercase"
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <label className="field__label">CEP</label>
          <input
            value={cep}
            onChange={e => setCep(e.target.value)}
            placeholder="90000-000"
            maxLength={9}
            inputMode="numeric"
            autoComplete="postal-code"
            className="input"
          />
        </div>
      </div>

      <hr className="border-line-soft" />

      <div>
        <p className={SECTION_TITLE}>Horário de funcionamento</p>
        <p className={SECTION_SUB}>
          Lembretes de revisão só são disparados pelo WhatsApp dentro desta janela
          (horário de Brasília).
        </p>
      </div>
      <div className="grid grid-cols-2 gap-3 max-w-[300px]">
        <div className="flex flex-col gap-1.5">
          <label className="field__label">Abre às</label>
          <input
            type="time"
            value={horarioInicio}
            onChange={(e) => setHorarioInicio(e.target.value)}
            className="input"
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <label className="field__label">Fecha às</label>
          <input
            type="time"
            value={horarioFim}
            onChange={(e) => setHorarioFim(e.target.value)}
            className="input"
          />
        </div>
      </div>
      <div className="flex flex-col gap-1.5">
        <label className="field__label">Dias de funcionamento</label>
        <div className="inline-flex flex-wrap gap-1.5">
          {DIA_LABELS.map(([num, label]) => {
            const active = diasSet.has(num)
            return (
              <button
                key={num}
                type="button"
                onClick={() => toggleDia(num)}
                aria-pressed={active}
                className={
                  'h-9 min-w-[44px] px-2.5 text-caption font-semibold rounded-md border transition-colors ' +
                  (active
                    ? 'bg-ink-12 text-white border-ink-12 shadow-sm'
                    : 'bg-surface text-ink-9 border-line hover:border-ink-9 hover:text-ink-12')
                }
              >
                {label}
              </button>
            )
          })}
        </div>
      </div>
      <SaveRow saving={saving} saved={saved} error={error} />
    </form>
  )
}

// ─── Fiscal e pagamento tab ──────────────────────────────────────────────────

const NFSE_OPTIONS = [
  { value: '', label: 'Não configurado' },
  { value: 'focus_nfe', label: 'Focus NFe (recomendado)' },
  { value: 'nfse_nacional_direto', label: 'NFS-e Nacional direto (gov.br)' },
]

function FiscalTab({ me, onSaved }: { me: OficinaMeResponse; onSaved: (m: OficinaMeResponse) => void }) {
  const [pixKey, setPixKey] = useState(me.pix_key ?? '')
  const [nfse, setNfse] = useState(me.nfse_provider ?? '')
  const [inscricao, setInscricao] = useState(me.inscricao_municipal ?? '')
  const [ibge, setIbge] = useState(me.municipio_codigo_ibge ?? '')
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [error, setError] = useState('')

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setSaving(true); setSaved(false); setError('')
    try {
      const updated = await patchMe({
        pix_key: pixKey || null,
        nfse_provider: nfse || null,
        inscricao_municipal: inscricao || null,
        municipio_codigo_ibge: ibge || null,
      })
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
        <label className="field__label">Chave Pix</label>
        <input value={pixKey} onChange={e => setPixKey(e.target.value)} placeholder="CPF, CNPJ, e-mail ou telefone" className="input" />
        <span className="text-micro text-ink-7">CPF, CNPJ, e-mail, telefone ou chave aleatória.</span>
      </div>
      <hr className="border-line-soft" />
      <div>
        <p className={SECTION_TITLE}>Nota Fiscal de Serviço (NFSe)</p>
        <p className={SECTION_SUB}>Dados fiscais necessários para emitir NFS-e via Focus NFe.</p>
      </div>
      <div className="flex flex-col gap-1.5">
        <label className="field__label">Provedor NFSe</label>
        <select value={nfse} onChange={e => setNfse(e.target.value)} className="input cursor-pointer">
          {NFSE_OPTIONS.map(o => (
            <option key={o.value} value={o.value}>{o.label}</option>
          ))}
        </select>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <div className="flex flex-col gap-1.5">
          <label className="field__label">Inscrição Municipal</label>
          <input
            value={inscricao}
            onChange={e => setInscricao(e.target.value)}
            placeholder="999999"
            inputMode="numeric"
            autoComplete="off"
            className="input"
          />
          <span className="text-micro text-ink-7">Número da IM emitido pela prefeitura.</span>
        </div>
        <div className="flex flex-col gap-1.5">
          <label className="field__label">Código IBGE do município</label>
          <input
            value={ibge}
            onChange={e => setIbge(e.target.value)}
            placeholder="4314902 (Porto Alegre)"
            className="input"
            inputMode="numeric"
            autoComplete="off"
            maxLength={7}
          />
          <span className="text-micro text-ink-7">
            7 dígitos. Consulta:{' '}
            <a
              href="https://www.ibge.gov.br/explica/codigos-dos-municipios.php"
              target="_blank"
              rel="noopener noreferrer"
              className="underline hover:text-ink-12"
            >
              tabela IBGE
            </a>
            .
          </span>
        </div>
      </div>
      <div className="bg-surface-2 border border-line rounded-lg p-3 text-caption text-ink-7 leading-relaxed">
        <strong className="text-ink-12">Status da emissão:</strong> a integração Focus NFe está
        codada e pronta. A emissão automática só começa quando o token{' '}
        <code className="font-mono bg-surface px-1 rounded">FOCUS_NFE_TOKEN</code> for configurado
        no Railway. Até lá, o pagamento de uma OS apenas registra um protocolo stub —
        nenhuma nota fiscal real é emitida.
      </div>
      <SaveRow saving={saving} saved={saved} error={error} />
    </form>
  )
}

// ─── DEAD: old standalone Mecanicos manager ──────────────────────────────────
// This component was the old Mecânicos tab content. After the 2026-05-15
// merge, mecânicos data is created/edited via UsuariosTab's invite form
// (when role=mecanico) and the dedicated section in nav is gone. Kept for
// one cycle in case we need to restore the standalone view; remove in the
// next cleanup pass if nothing references it.
// eslint-disable-next-line @typescript-eslint/no-unused-vars
function EquipeTab({ isAdmin }: { isAdmin: boolean }) {
  const [mecanicos, setMecanicos] = useState<MecanicoResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [newNome, setNewNome] = useState('')
  const [newEsp, setNewEsp] = useState('')
  const [newComissao, setNewComissao] = useState('')
  // Login fields — only admin sees them
  const [criarLogin, setCriarLogin] = useState(false)
  const [newEmail, setNewEmail] = useState('')
  const [newSenha, setNewSenha] = useState('')
  const [createdKey, setCreatedKey] = useState<string | null>(null)
  const [addError, setAddError] = useState<string | null>(null)
  const [adding, setAdding] = useState(false)
  const [editId, setEditId] = useState<string | null>(null)
  const [editNome, setEditNome] = useState('')
  const [editEsp, setEditEsp] = useState('')
  const [editComissao, setEditComissao] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    getMecanicos().then(setMecanicos).finally(() => setLoading(false))
  }, [])

  async function add(e: React.FormEvent) {
    e.preventDefault()
    if (!newNome.trim()) return
    setAdding(true)
    setAddError(null)
    try {
      const pct = newComissao.trim() ? Number(newComissao) : null
      const m = await criarMecanico({
        nome: newNome.trim(),
        especialidade: newEsp.trim() || undefined,
        comissao_pct: pct !== null && Number.isFinite(pct) ? pct : null,
      })
      setMecanicos(prev => [...prev, m])

      // If admin chose to also create a login, mirror this mecanico into
      // /api/users with role=mecanico. The two records are independent
      // (no FK), but conventionally share name + email so the dono can
      // associate them mentally.
      if (criarLogin && newEmail.trim() && newSenha.trim()) {
        try {
          const api = await import('@/lib/api')
          const u = await api.criarUsuario({
            nome: newNome.trim(),
            email: newEmail.trim().toLowerCase(),
            senha: newSenha.trim(),
            role: 'mecanico',
          })
          setCreatedKey(u.api_key)
        } catch (err) {
          // Mecanico já foi criado; só mostramos o erro do login.
          setAddError(
            'Mecânico cadastrado, mas falha ao criar login: ' +
            (err instanceof Error ? err.message : String(err)),
          )
        }
      }

      setNewNome(''); setNewEsp(''); setNewComissao('')
      setNewEmail(''); setNewSenha(''); setCriarLogin(false)
      setShowForm(false)
    } finally {
      setAdding(false)
    }
  }

  async function saveEdit(id: string) {
    setSaving(true)
    try {
      const pct = editComissao.trim() ? Number(editComissao) : null
      const m = await patchMecanico(id, {
        nome: editNome.trim(),
        especialidade: editEsp.trim() || null,
        comissao_pct: pct !== null && Number.isFinite(pct) ? pct : null,
      })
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

  if (loading) return <SkeletonEquipe rows={3} />

  return (
    <div className="space-y-5">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className={SECTION_TITLE}>Mecânicos</p>
          <p className={SECTION_SUB}>
            {mecanicos.length} cadastrado{mecanicos.length !== 1 ? 's' : ''} · aparecem no dropdown da OS, com comissão e especialidade. Para gerenciar logins e acessos, vá em <strong>Equipe</strong>.
          </p>
        </div>
        <button
          onClick={() => setShowForm(v => !v)}
          className="btn btn--primary btn--sm shrink-0"
        >
          + Adicionar
        </button>
      </div>

      {createdKey && (
        <div className="bg-accent-soft border border-accent/30 rounded-mk-md p-3 text-caption">
          <div className="font-semibold text-accent-deep mb-1">
            Login criado — anote a chave de API agora, não será exibida novamente:
          </div>
          <code className="block text-micro font-mono break-all bg-surface border border-accent/40 rounded-mk-sm p-2 text-accent-deep">
            {createdKey}
          </code>
          <button
            onClick={() => setCreatedKey(null)}
            className="mt-2 text-accent-deep underline"
          >
            Já anotei, ocultar
          </button>
        </div>
      )}

      {showForm && (
        <form onSubmit={add} className="bg-surface-2 rounded-lg p-4 space-y-3 border border-line">
          <p className="text-body font-semibold text-ink-12">Novo mecânico</p>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div className="flex flex-col gap-1.5">
              <label className="field__label">Nome *</label>
              <input value={newNome} onChange={e => setNewNome(e.target.value)} placeholder="Ex: João Silva" className="input" required />
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="field__label">Especialidade</label>
              <input value={newEsp} onChange={e => setNewEsp(e.target.value)} placeholder="Ex: Motor, Elétrica…" className="input" />
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="field__label">Comissão (%)</label>
              <input
                type="number"
                min="0"
                max="100"
                step="0.5"
                value={newComissao}
                onChange={e => setNewComissao(e.target.value)}
                placeholder="30"
                className="input"
              />
              <span className="text-micro text-ink-7">% da mão de obra paga ao mecânico.</span>
            </div>
          </div>

          {isAdmin && (
            <div className="border-t border-line pt-3 space-y-3">
              <label className="flex items-center gap-2 text-caption text-ink-9 cursor-pointer">
                <input
                  type="checkbox"
                  checked={criarLogin}
                  onChange={e => setCriarLogin(e.target.checked)}
                  className="cursor-pointer"
                />
                <span className="font-semibold">Criar login para o mecânico acessar o app</span>
              </label>
              {criarLogin && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div className="flex flex-col gap-1.5">
                    <label className="field__label">Email *</label>
                    <input
                      type="email"
                      value={newEmail}
                      onChange={e => setNewEmail(e.target.value)}
                      placeholder="joao@oficina.com.br"
                      inputMode="email"
                      autoComplete="email"
                      autoCapitalize="none"
                      className="input"
                      required={criarLogin}
                    />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <label className="field__label">Senha temporária *</label>
                    <input
                      type="text"
                      value={newSenha}
                      onChange={e => setNewSenha(e.target.value)}
                      placeholder="Ex: troca-isso-123"
                      minLength={6}
                      className="input"
                      required={criarLogin}
                    />
                    <span className="text-micro text-ink-7">
                      Combine com o mecânico, ele troca depois.
                    </span>
                  </div>
                </div>
              )}
            </div>
          )}

          {addError && <p className="field__error" role="alert" aria-live="polite">{addError}</p>}

          <div className="flex gap-2 justify-end">
            <button type="button" onClick={() => setShowForm(false)} className="h-control-touch md:h-control px-3 text-caption text-ink-7 hover:text-ink-12 rounded-md transition-colors">
              Cancelar
            </button>
            <button type="submit" disabled={adding} className="h-control-touch md:h-control px-3 bg-ink-12 text-white text-caption font-semibold rounded-md hover:bg-ink-12 transition-colors disabled:opacity-50">
              {adding ? 'Adicionando…' : 'Adicionar'}
            </button>
          </div>
        </form>
      )}

      {mecanicos.length === 0 && !showForm ? (
        <EmptyState
          icon={EmptyIcon.wrench}
          title="Nenhum mecânico cadastrado"
          description="Cadastre os mecânicos da oficina pra atribuir mão de obra nas OS e calcular comissões."
          inline
          action={
            <button
              onClick={() => setShowForm(true)}
              className="btn btn--primary btn--sm"
            >
              + Adicionar primeiro mecânico
            </button>
          }
        />
      ) : (
        <div className="divide-y divide-line-soft">
          {mecanicos.map(m => (
            <div key={m.id} className="py-3">
              {editId === m.id ? (
                <div className="space-y-2">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
                    <input value={editNome} onChange={e => setEditNome(e.target.value)} className="input" placeholder="Nome" />
                    <input value={editEsp} onChange={e => setEditEsp(e.target.value)} className="input" placeholder="Especialidade" />
                    <input
                      type="number"
                      min="0"
                      max="100"
                      step="0.5"
                      value={editComissao}
                      onChange={e => setEditComissao(e.target.value)}
                      className="input"
                      placeholder="Comissão %"
                    />
                  </div>
                  <div className="flex gap-2 justify-end">
                    <button type="button" onClick={() => setEditId(null)} className="text-caption text-ink-7 hover:text-ink-12 transition-colors px-2 py-1">Cancelar</button>
                    <button type="button" onClick={() => saveEdit(m.id)} disabled={saving} className="h-control-sm px-3 bg-ink-12 text-white text-caption font-semibold rounded-md hover:bg-ink-12 transition-colors disabled:opacity-50">
                      {saving ? 'Salvando…' : 'Salvar'}
                    </button>
                  </div>
                </div>
              ) : (
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 flex-1 min-w-0">
                    <span
                      className={`avatar avatar--sm ${m.ativo ? 't-3' : 't-1'}`}
                      style={m.ativo ? undefined : { opacity: 0.55 }}
                    >
                      {(m.nome.split(' ').filter(Boolean).map(p => p[0]).slice(0, 2).join('') || '?').toUpperCase()}
                    </span>
                    <div className="flex-1 min-w-0">
                      <p className={`text-body font-semibold ${m.ativo ? 'text-ink-12' : 'text-ink-7 line-through'}`}>{m.nome}</p>
                      <p className="text-caption text-ink-7">
                        {m.especialidade ?? <span className="italic">Sem especialidade</span>}
                        {m.comissao_pct && (
                          <span className="ml-2 num">· {Number(m.comissao_pct).toFixed(0)}% comissão</span>
                        )}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <span className={`badge ${m.ativo ? 'badge--done' : 'badge--draft'}`}>
                      {m.ativo ? 'Ativo' : 'Inativo'}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setEditId(m.id)
                        setEditNome(m.nome)
                        setEditEsp(m.especialidade ?? '')
                        setEditComissao(m.comissao_pct ?? '')
                      }}
                      className="btn btn--quiet btn--sm"
                    >
                      Editar
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleAtivo(m)}
                      className="btn btn--quiet btn--sm"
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

// ─── Fornecedores tab ────────────────────────────────────────────────────────

function FornecedoresTab() {
  const [fornecedores, setFornecedores] = useState<Fornecedor[]>([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [newNome, setNewNome] = useState('')
  const [newWhatsapp, setNewWhatsapp] = useState('')
  const [newEsp, setNewEsp] = useState('')
  const [adding, setAdding] = useState(false)
  const [editing, setEditing] = useState<Fornecedor | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    getFornecedores()
      .then(setFornecedores)
      .catch((e) => setError(String(e)))
      .finally(() => setLoading(false))
  }, [])

  async function add(e: React.FormEvent) {
    e.preventDefault()
    if (!newNome.trim()) return
    setAdding(true); setError('')
    try {
      const created = await criarFornecedor({
        nome: newNome.trim(),
        whatsapp: newWhatsapp.trim() || null,
        especialidade: newEsp.trim() || null,
      })
      setFornecedores((prev) => [...prev, created].sort((a, b) => a.nome.localeCompare(b.nome)))
      setNewNome(''); setNewWhatsapp(''); setNewEsp(''); setShowForm(false)
    } catch (err) {
      setError(String(err))
    } finally {
      setAdding(false)
    }
  }

  async function saveEdit() {
    if (!editing) return
    try {
      const updated = await patchFornecedor(editing.id, {
        nome: editing.nome,
        whatsapp: editing.whatsapp,
        especialidade: editing.especialidade,
      })
      setFornecedores((prev) => prev.map((f) => (f.id === updated.id ? updated : f)))
      setEditing(null)
    } catch (err) {
      setError(String(err))
    }
  }

  async function toggleAtivo(f: Fornecedor) {
    try {
      const updated = await patchFornecedor(f.id, { ativo: !f.ativo })
      setFornecedores((prev) => prev.map((x) => (x.id === updated.id ? updated : x)))
    } catch (err) {
      setError(String(err))
    }
  }

  if (loading) return <SkeletonEquipe rows={3} />

  return (
    <div className="space-y-5">
      <div className="flex items-start justify-between">
        <div>
          <p className={SECTION_TITLE}>Fornecedores de peças</p>
          <p className={SECTION_SUB}>
            Cadastre os fornecedores que você usa pra que o "Pedir" envie WhatsApp automaticamente.
          </p>
        </div>
        {!showForm && (
          <button
            onClick={() => setShowForm(true)}
            className="h-control-lg px-3.5 bg-ink-12 text-white text-body font-semibold rounded-md hover:bg-ink-12 transition-colors"
          >
            + Novo fornecedor
          </button>
        )}
      </div>

      {error && <p className="text-body text-red" role="alert" aria-live="polite">{error}</p>}

      {showForm && (
        <form onSubmit={add} className="bg-surface-2 border border-line rounded-lg p-4 space-y-3">
          <p className="text-micro font-semibold text-ink-7 uppercase tracking-widest">Novo fornecedor</p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div className="flex flex-col gap-1">
              <label className="field__label">Nome</label>
              <input
                value={newNome}
                onChange={(e) => setNewNome(e.target.value)}
                placeholder="AutoPeças BR"
                className="input"
                autoFocus
                required
              />
            </div>
            <div className="flex flex-col gap-1">
              <label className="field__label">WhatsApp</label>
              <input
                value={newWhatsapp}
                onChange={(e) => setNewWhatsapp(e.target.value)}
                placeholder="+5511999999999"
                className="input"
                type="tel"
                inputMode="tel"
                autoComplete="tel"
              />
            </div>
            <div className="flex flex-col gap-1 md:col-span-2">
              <label className="field__label">Especialidade <span className="text-ink-7 font-normal">(opcional)</span></label>
              <input
                value={newEsp}
                onChange={(e) => setNewEsp(e.target.value)}
                placeholder="Filtros, freios, suspensão…"
                className="input"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={() => { setShowForm(false); setNewNome(''); setNewWhatsapp(''); setNewEsp('') }}
              className="h-control-lg px-4 border border-line bg-surface text-body font-medium text-ink-12 rounded-md hover:border-ink-12 transition-colors"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={adding}
              className="h-control-lg px-4 bg-ink-12 text-white text-body font-semibold rounded-md hover:bg-ink-12 transition-colors disabled:opacity-50"
            >
              {adding ? 'Salvando…' : 'Salvar'}
            </button>
          </div>
        </form>
      )}

      {fornecedores.length === 0 && !showForm ? (
        <EmptyState
          icon={EmptyIcon.truck}
          title="Nenhum fornecedor cadastrado"
          description="Cadastre os fornecedores que você usa pra que o botão Pedir envie WhatsApp automaticamente."
          inline
          action={
            <button
              onClick={() => setShowForm(true)}
              className="btn btn--primary btn--sm"
            >
              + Novo fornecedor
            </button>
          }
        />
      ) : (
        <div className="space-y-2">
          {fornecedores.map((f) => (
            <div
              key={f.id}
              className={`bg-surface border border-line rounded-lg p-3.5 ${!f.ativo ? 'opacity-50' : ''}`}
            >
              {editing?.id === f.id ? (
                <div className="space-y-2">
                  <input
                    value={editing.nome}
                    onChange={(e) => setEditing({ ...editing, nome: e.target.value })}
                    className="input"
                    placeholder="Nome"
                  />
                  <input
                    value={editing.whatsapp ?? ''}
                    onChange={(e) => setEditing({ ...editing, whatsapp: e.target.value })}
                    className="input"
                    placeholder="WhatsApp"
                  />
                  <input
                    value={editing.especialidade ?? ''}
                    onChange={(e) => setEditing({ ...editing, especialidade: e.target.value })}
                    className="input"
                    placeholder="Especialidade"
                  />
                  <div className="flex justify-end gap-2">
                    <button
                      onClick={() => setEditing(null)}
                      className="h-control-touch md:h-control px-3 border border-line bg-surface text-caption text-ink-12 rounded-md hover:border-ink-12 transition-colors"
                    >
                      Cancelar
                    </button>
                    <button
                      onClick={saveEdit}
                      className="h-control-touch md:h-control px-3 bg-ink-12 text-white text-caption font-semibold rounded-md hover:bg-ink-12 transition-colors"
                    >
                      Salvar
                    </button>
                  </div>
                </div>
              ) : (
                <div className="flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-body font-medium text-ink-12 truncate">{f.nome}</p>
                    <p className="text-caption text-ink-7 font-mono truncate">
                      {f.whatsapp ?? <span className="font-sans italic">sem WhatsApp</span>}
                      {f.especialidade && <span className="font-sans"> · {f.especialidade}</span>}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      onClick={() => setEditing(f)}
                      className="h-control-sm px-2.5 text-micro text-ink-7 rounded-md hover:bg-surface-2 hover:text-ink-12 border border-transparent hover:border-line transition-colors"
                    >
                      Editar
                    </button>
                    <button
                      onClick={() => toggleAtivo(f)}
                      className="h-control-sm px-2.5 text-micro text-ink-7 rounded-md hover:bg-surface-2 hover:text-ink-12 border border-transparent hover:border-line transition-colors"
                    >
                      {f.ativo ? 'Desativar' : 'Ativar'}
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

// ─── Integration card primitives ────────────────────────────────────────────

type IntegrationStatus = 'connected' | 'sandbox' | 'pending' | 'soon'

const STATUS_STYLES: Record<IntegrationStatus, { label: string; cls: string }> = {
  connected: { label: 'Conectado', cls: 'bg-green-soft text-green border-green/20' },
  sandbox: { label: 'Sandbox', cls: 'bg-accent-soft text-accent-deep border-accent/30' },
  pending: { label: 'Pendente', cls: 'bg-surface-2 text-ink-7 border-line' },
  soon: { label: 'Em breve', cls: 'bg-blue-soft text-blue border-blue/20' },
}

function IntegrationCard({
  icon,
  iconBg,
  title,
  subtitle,
  description,
  status,
  detail,
  children,
}: {
  icon: React.ReactNode
  iconBg: string
  title: string
  subtitle?: string
  description: string
  status: IntegrationStatus
  detail?: React.ReactNode
  children?: React.ReactNode
}) {
  const isMuted = status === 'soon'
  return (
    <div
      className={`bg-surface border border-line rounded-mk-lg p-4 ${
        isMuted ? 'opacity-70' : ''
      }`}
    >
      <div className="flex items-start gap-3">
        <div
          className="shrink-0 w-10 h-control-lg rounded-lg flex items-center justify-center text-white"
          style={{ background: iconBg }}
        >
          {icon}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="text-section font-semibold text-ink-12 leading-tight">{title}</p>
              {subtitle && (
                <p className="text-micro text-ink-7 mt-0.5">{subtitle}</p>
              )}
            </div>
            <span
              className={`shrink-0 text-meta font-semibold uppercase tracking-wide px-2 py-0.5 rounded-full border ${STATUS_STYLES[status].cls}`}
            >
              {STATUS_STYLES[status].label}
            </span>
          </div>
          <p className="text-caption text-ink-9 mt-2 leading-relaxed">{description}</p>
          {detail && <div className="mt-3">{detail}</div>}
          {children && (
            <div className="mt-3 pt-3 border-t border-line-soft flex items-center gap-2 flex-wrap">
              {children}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

// ─── Test message panel ─────────────────────────────────────────────────────

function TestWhatsAppPanel({ defaultPhone }: { defaultPhone?: string }) {
  const [open, setOpen] = useState(false)
  const [telefone, setTelefone] = useState(defaultPhone ?? '')
  const [sending, setSending] = useState(false)
  const [result, setResult] = useState<{ ok: boolean; msg: string } | null>(null)

  async function send() {
    if (!telefone.trim()) {
      setResult({ ok: false, msg: 'Informe o telefone com DDD.' })
      return
    }
    setSending(true)
    setResult(null)
    try {
      await testWhatsApp(telefone.trim())
      setResult({ ok: true, msg: 'Mensagem enviada! Verifique o WhatsApp.' })
    } catch (err) {
      setResult({ ok: false, msg: err instanceof Error ? err.message : String(err) })
    } finally {
      setSending(false)
    }
  }

  if (!open) {
    return (
      <button
        onClick={() => setOpen(true)}
        className="flex items-center gap-1.5 h-control-touch md:h-control px-3 border border-line bg-surface text-ink-12 text-caption font-medium rounded-md hover:border-ink-12 transition-colors"
      >
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
          <path d="M22 2 11 13" />
          <path d="m22 2-7 20-4-9-9-4Z" />
        </svg>
        Testar envio
      </button>
    )
  }

  return (
    <div className="w-full bg-surface-2 border border-line rounded-lg p-3 space-y-2.5">
      <p className="text-micro font-semibold text-ink-7 uppercase tracking-widest">Enviar teste</p>
      <div className="flex gap-2">
        <input
          type="tel"
          placeholder="+5511999999999"
          value={telefone}
          onChange={(e) => setTelefone(e.target.value)}
          inputMode="tel"
          autoComplete="tel"
          className="input flex-1"
        />
        <button
          onClick={send}
          disabled={sending}
          className="h-control-lg px-4 bg-ink-12 text-white text-caption font-semibold rounded-md hover:bg-ink-12 transition-colors disabled:opacity-50 shrink-0"
        >
          {sending ? 'Enviando…' : 'Enviar'}
        </button>
        <button
          onClick={() => { setOpen(false); setResult(null) }}
          className="h-control-lg px-3 border border-line bg-surface text-ink-7 text-caption rounded-md hover:border-ink-12 hover:text-ink-12 transition-colors shrink-0"
        >
          Fechar
        </button>
      </div>
      {result && (
        <p className={`text-caption ${result.ok ? 'text-green' : 'text-red'}`}>
          {result.ok ? '✓' : '⚠'} {result.msg}
        </p>
      )}
      <p className="text-micro text-ink-7">
        Use o número com código do país. No sandbox do Twilio o destinatário precisa ter
        respondido <code className="font-mono">join &lt;code&gt;</code> previamente.
      </p>
    </div>
  )
}

function TestNFSePanel({ disabled }: { disabled: boolean }) {
  const [sending, setSending] = useState(false)
  const [result, setResult] = useState<{
    ok: boolean
    msg: string
    protocolo?: string
    pdf?: string | null
    sandbox?: boolean
  } | null>(null)

  async function send() {
    setSending(true)
    setResult(null)
    try {
      const r = await testNFSe()
      setResult({
        ok: true,
        msg: 'Nota de teste emitida.',
        protocolo: r.numero_protocolo,
        pdf: r.pdf_url,
        sandbox: r.sandbox,
      })
    } catch (err) {
      setResult({ ok: false, msg: err instanceof Error ? err.message : String(err) })
    } finally {
      setSending(false)
    }
  }

  return (
    <div className="w-full">
      <button
        onClick={send}
        disabled={disabled || sending}
        title={disabled ? 'Configure FOCUS_NFE_TOKEN e os dados fiscais primeiro' : ''}
        className="flex items-center gap-1.5 h-control-touch md:h-control px-3 border border-line bg-surface text-ink-12 text-caption font-medium rounded-md hover:border-ink-12 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
      >
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <polyline points="20 6 9 17 4 12" />
        </svg>
        {sending ? 'Emitindo…' : 'Testar emissão'}
      </button>
      {result && (
        <div
          className={`mt-2 p-2.5 rounded text-caption ${
            result.ok ? 'bg-green-soft text-green' : 'bg-red-soft text-red border border-red-deep/20'
          }`}
        >
          <p className="font-medium">{result.ok ? '✓' : '⚠'} {result.msg}</p>
          {result.protocolo && (
            <p className="font-mono text-micro mt-1">Protocolo: {result.protocolo}</p>
          )}
          {result.pdf && (
            <a
              href={result.pdf}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-block mt-1 underline text-micro"
            >
              Abrir PDF →
            </a>
          )}
          {result.ok && result.sandbox && (
            <p className="text-micro mt-1 opacity-75">Modo homologação — nota não vale fiscalmente.</p>
          )}
        </div>
      )}
    </div>
  )
}

// ─── Integrações tab ────────────────────────────────────────────────────────

function IntegracoesTab({ me, onGoToFiscal }: { me: OficinaMeResponse; onGoToFiscal: () => void }) {
  const [status, setStatus] = useState<IntegrationsStatus | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    getIntegrationsStatus()
      .then(setStatus)
      .catch(() => { /* silent */ })
      .finally(() => setLoading(false))
  }, [])

  if (loading) {
    return <SkeletonIntegrations count={3} />
  }

  const wppMode = status?.whatsapp.mode ?? 'off'
  const wppStatus: IntegrationStatus =
    wppMode === 'production' ? 'connected' : wppMode === 'sandbox' ? 'sandbox' : 'pending'

  const nfseMode = status?.nfse.mode ?? 'pending'
  const nfseStatus: IntegrationStatus =
    nfseMode === 'production' || nfseMode === 'sandbox' ? 'connected' : 'pending'
  const pixStatus: IntegrationStatus = status?.pix.connected ? 'connected' : 'pending'

  return (
    <div className="space-y-5">
      <div>
        <p className={SECTION_TITLE}>Integrações ativas</p>
        <p className={SECTION_SUB}>
          Conecte serviços externos para automatizar mensagens, notas fiscais e pagamentos.
        </p>
      </div>

      <div className="space-y-3">
        {/* WhatsApp */}
        <IntegrationCard
          icon={
            <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
              <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 0 1-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 0 1-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 0 1 2.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0 0 12.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 0 0 5.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 0 0-3.48-8.413Z" />
            </svg>
          }
          iconBg="#25D366"
          title="WhatsApp Business"
          subtitle="via Twilio"
          description="Envia orçamentos, lembretes de revisão e cobranças Pix automaticamente para seus clientes."
          status={wppStatus}
          detail={
            status?.whatsapp.from_number && (
              <div className="flex items-center gap-2 text-caption">
                <span className="text-ink-7">Remetente:</span>
                <code className="font-mono text-ink-12 bg-surface-2 px-2 py-0.5 rounded">
                  {status.whatsapp.from_number}
                </code>
                {wppMode === 'sandbox' && (
                  <span className="text-micro text-accent-deep">Aprove para produção no Twilio Console</span>
                )}
              </div>
            )
          }
        >
          <TestWhatsAppPanel />
        </IntegrationCard>

        {/* NFSe */}
        <IntegrationCard
          icon={
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
              <polyline points="14 2 14 8 20 8" />
              <line x1="16" y1="13" x2="8" y2="13" />
              <line x1="16" y1="17" x2="8" y2="17" />
              <line x1="10" y1="9" x2="8" y2="9" />
            </svg>
          }
          iconBg="#1E40AF"
          title="NFSe via Focus NFe"
          subtitle="Nota Fiscal de Serviço Eletrônica"
          description={
            nfseMode === 'production'
              ? 'Emitindo NFS-e de produção automaticamente quando uma OS é paga.'
              : nfseMode === 'sandbox'
              ? 'Emitindo NFS-e em homologação. Valide com uma nota de teste antes de virar produção.'
              : nfseMode === 'ready'
              ? 'Dados fiscais cadastrados. Aguardando ativação do trial Focus NFe (FOCUS_NFE_TOKEN no Railway).'
              : 'Cadastre CNPJ, Inscrição Municipal e código IBGE do município para preparar a integração Focus NFe.'
          }
          status={nfseStatus}
          detail={
            <div className="space-y-1.5 text-caption">
              <div className="flex items-center gap-3 flex-wrap">
                <div className="flex items-center gap-1.5">
                  <span className="text-ink-7">Modo:</span>
                  <span
                    className={`font-medium capitalize px-1.5 py-0.5 rounded text-micro ${
                      nfseMode === 'production'
                        ? 'bg-green-soft text-green'
                        : nfseMode === 'sandbox'
                        ? 'bg-accent-soft text-accent-deep'
                        : nfseMode === 'ready'
                        ? 'bg-blue-soft text-blue'
                        : 'bg-surface-2 text-ink-7'
                    }`}
                  >
                    {nfseMode === 'production'
                      ? 'Produção'
                      : nfseMode === 'sandbox'
                      ? 'Homologação'
                      : nfseMode === 'ready'
                      ? 'Pronto, aguardando token'
                      : 'Pendente'}
                  </span>
                </div>
                {status?.nfse.cnpj && (
                  <div className="flex items-center gap-1.5">
                    <span className="text-ink-7">CNPJ:</span>
                    <code className="font-mono text-ink-12">{status.nfse.cnpj}</code>
                  </div>
                )}
                {status?.nfse.inscricao_municipal && (
                  <div className="flex items-center gap-1.5">
                    <span className="text-ink-7">IM:</span>
                    <code className="font-mono text-ink-12">{status.nfse.inscricao_municipal}</code>
                  </div>
                )}
                {status?.nfse.municipio_codigo_ibge && (
                  <div className="flex items-center gap-1.5">
                    <span className="text-ink-7">IBGE:</span>
                    <code className="font-mono text-ink-12">{status.nfse.municipio_codigo_ibge}</code>
                  </div>
                )}
              </div>
            </div>
          }
        >
          <TestNFSePanel disabled={nfseMode === 'pending' || nfseMode === 'ready'} />
          <button
            onClick={onGoToFiscal}
            className="flex items-center gap-1.5 h-control-touch md:h-control px-3 border border-line bg-surface text-ink-12 text-caption font-medium rounded-md hover:border-ink-12 transition-colors"
          >
            Configurar →
          </button>
        </IntegrationCard>

        {/* PIX */}
        <IntegrationCard
          icon={
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M9.5 2.5 2.5 9.5a2.5 2.5 0 0 0 0 3.5l7 7a2.5 2.5 0 0 0 3.5 0l7-7a2.5 2.5 0 0 0 0-3.5l-7-7a2.5 2.5 0 0 0-3.5 0Z" />
              <path d="m7 12 3-3 3 3" />
              <path d="m11 14 3 3 3-3" />
            </svg>
          }
          iconBg="#00B289"
          title="Pix"
          subtitle="Pagamento instantâneo"
          description="Gera QR Code e código copia-e-cola para o cliente pagar a OS pelo banco. Funciona com qualquer chave Pix válida."
          status={pixStatus}
          detail={
            status?.pix.connected && status.pix.key ? (
              <div className="flex items-center gap-2 text-caption">
                <span className="text-ink-7">Chave:</span>
                <code className="font-mono text-ink-12 bg-surface-2 px-2 py-0.5 rounded truncate max-w-[280px]">
                  {status.pix.key}
                </code>
              </div>
            ) : (
              <p className="text-caption text-ink-7">Cadastre sua chave Pix para começar a receber pagamentos.</p>
            )
          }
        >
          <button
            onClick={onGoToFiscal}
            className="flex items-center gap-1.5 h-control-touch md:h-control px-3 border border-line bg-surface text-ink-12 text-caption font-medium rounded-md hover:border-ink-12 transition-colors"
          >
            Configurar →
          </button>
        </IntegrationCard>
      </div>

      <div className="pt-2">
        <p className="text-micro font-semibold text-ink-7 uppercase tracking-widest mb-3">Em breve</p>
        <div className="space-y-3">
          <IntegrationCard
            icon={
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
                <line x1="16" y1="2" x2="16" y2="6" />
                <line x1="8" y1="2" x2="8" y2="6" />
                <line x1="3" y1="10" x2="21" y2="10" />
              </svg>
            }
            iconBg="#4285F4"
            title="Google Calendar"
            subtitle="Agendamento integrado"
            description="Sincroniza horários da oficina e compromissos das OS direto no calendário do Google. Receba notificações de cada agendamento."
            status="soon"
          />
          <IntegrationCard
            icon={
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" />
                <polyline points="22,6 12,13 2,6" />
              </svg>
            }
            iconBg="#EA4335"
            title="E-mail"
            subtitle="Recibos e notificações"
            description="Envia recibos automáticos por e-mail quando a OS é paga, além de notificações de lembrete de revisão."
            status="soon"
          />
          <IntegrationCard
            icon={
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <line x1="12" y1="1" x2="12" y2="23" />
                <path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" />
              </svg>
            }
            iconBg="#635BFF"
            title="Stripe"
            subtitle="Cobrança recorrente"
            description="Cobre seus clientes que possuem plano de manutenção mensal direto no cartão, com gestão automática de inadimplência."
            status="soon"
          />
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
          <label className="field__label">E-mail</label>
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
          <label className="field__label">Senha atual</label>
          <input
            type="password"
            value={senhaAtual}
            onChange={e => setSenhaAtual(e.target.value)}
            autoComplete="current-password"
            className="input"
            required
          />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="flex flex-col gap-1.5">
            <label className="field__label">Nova senha</label>
            <input
              type="password"
              value={novaSenha}
              onChange={e => setNovaSenha(e.target.value)}
              autoComplete="new-password"
              className="input"
              required
              minLength={8}
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <label className="field__label">Confirmar nova senha</label>
            <input
              type="password"
              value={confirmar}
              onChange={e => setConfirmar(e.target.value)}
              autoComplete="new-password"
              className="input"
              required
            />
          </div>
        </div>
        <SaveRow saving={savingPwd} saved={savedPwd} error={pwdError} />
      </form>
    </div>
  )
}

// ─── Usuários tab ─────────────────────────────────────────────────────────────

const ROLE_LABELS: Record<string, string> = {
  admin: 'Administrador',
  gerente: 'Gerente',
  recepcao: 'Recepção',
  mecanico: 'Mecânico',
}

function UsuariosTab({ me }: { me: OficinaMeResponse }) {
  const confirm = useConfirm()
  const toast = useToast()
  const [users, setUsers] = useState<import('@/lib/api').UsuarioResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [showInvite, setShowInvite] = useState(false)
  const [nome, setNome] = useState('')
  const [email, setEmail] = useState('')
  const [senha, setSenha] = useState('')
  const [role, setRole] = useState<import('@/lib/api').UserRole>('mecanico')
  // Mecanico-only fields. Shown when role === 'mecanico'. Behind the
  // scenes these write to the separate `mecanicos` table (which feeds
  // MecanicoSelect on OS detail) so the dropdown stays populated.
  const [especialidade, setEspecialidade] = useState('')
  const [comissaoPct, setComissaoPct] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [createdKey, setCreatedKey] = useState<string | null>(null)
  // name (lowercase) → mecanico row, so we can show comissão/especialidade
  // inline next to mecânico users in the table.
  const [mecByNome, setMecByNome] = useState<Record<string, MecanicoResponse>>({})
  // Admin password-reset modal — only opens when admin clicks "Definir senha"
  // on a row. Closes on success/cancel.
  const [resetTarget, setResetTarget] = useState<import('@/lib/api').UsuarioResponse | null>(null)
  // Guest memberships — users whose primary oficina is elsewhere but have
  // been granted access here. Empty for solo oficinas.
  const [guests, setGuests] = useState<import('@/lib/api').MemberEntry[]>([])
  const [showAddGuest, setShowAddGuest] = useState(false)

  const isAdmin = me.user_role === 'admin'

  async function refresh() {
    setLoading(true)
    try {
      const [list, members, mecanicos] = await Promise.all([
        import('@/lib/api').then((m) => m.listarUsuarios()),
        import('@/lib/api').then((m) => m.listarMembros()),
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
    if (isAdmin) refresh()
    else setLoading(false)
  }, [isAdmin])

  async function revokeGuest(g: import('@/lib/api').MemberEntry) {
    const ok = await confirm({
      title: 'Remover membro',
      message: `Remover ${g.nome} desta oficina? O acesso à oficina original deste usuário não muda.`,
      confirmLabel: 'Remover',
      variant: 'danger',
    })
    if (!ok) return
    try {
      await import('@/lib/api').then((m) => m.removerMembro(g.user_id))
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
      const created = await import('@/lib/api').then((m) =>
        m.criarUsuario({ nome, email, senha, role }),
      )
      setCreatedKey(created.api_key)

      // For mecânicos, also create the paired mecanicos row so they show
      // up in the OS-assignment dropdown (MecanicoSelect queries the
      // mecanicos table, not usuarios). Especialidade + comissão are
      // optional — empty values just mean "no specialty/no commission."
      if (role === 'mecanico') {
        try {
          const pct = comissaoPct.trim() ? Number(comissaoPct) : null
          await criarMecanico({
            nome: nome.trim(),
            especialidade: especialidade.trim() || undefined,
            comissao_pct: pct !== null && Number.isFinite(pct) ? pct : null,
          })
        } catch (mecErr: unknown) {
          // User row already exists; surface the secondary failure but
          // don't roll back — the admin can manage the mecanico data
          // later if creation fails.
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

  async function toggleAtivo(u: import('@/lib/api').UsuarioResponse) {
    await import('@/lib/api').then((m) => m.atualizarUsuario(u.id, { ativo: !u.ativo }))
    await refresh()
  }

  async function changeRole(
    u: import('@/lib/api').UsuarioResponse,
    novo: import('@/lib/api').UserRole,
  ) {
    await import('@/lib/api').then((m) => m.atualizarUsuario(u.id, { role: novo }))
    await refresh()
  }

  async function regen(u: import('@/lib/api').UsuarioResponse) {
    const ok = await confirm({
      title: 'Gerar nova chave',
      message: `A chave atual de ${u.nome} deixará de funcionar e o usuário precisará fazer login novamente.`,
      confirmLabel: 'Gerar nova chave',
      variant: 'danger',
    })
    if (!ok) return
    const r = await import('@/lib/api').then((m) => m.regenerarChaveUsuario(u.id))
    setCreatedKey(r.api_key)
    toast.success('Nova chave gerada')
    await refresh()
  }

  async function remove(u: import('@/lib/api').UsuarioResponse) {
    const ok = await confirm({
      title: 'Excluir usuário',
      message: `Excluir ${u.nome}? Essa ação não pode ser desfeita.`,
      confirmLabel: 'Excluir',
      variant: 'danger',
    })
    if (!ok) return
    await import('@/lib/api').then((m) => m.deletarUsuario(u.id))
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
                onChange={(e) => setRole(e.target.value as import('@/lib/api').UserRole)}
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
            <thead className="bg-surface-2 text-micro uppercase tracking-wide text-ink-7">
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
                      onChange={(e) =>
                        changeRole(u, e.target.value as import('@/lib/api').UserRole)
                      }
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
                        onClick={() => toggleAtivo(u)}
                        className="h-control-sm px-2.5 text-micro font-medium text-ink-9 rounded-md border border-line bg-surface hover:border-ink-9 hover:text-ink-12 transition-colors"
                        title={u.ativo ? 'Desativar acesso' : 'Reativar acesso'}
                      >
                        {u.ativo ? 'Desativar' : 'Ativar'}
                      </button>
                      <button
                        onClick={() => regen(u)}
                        className="h-control-sm px-2.5 text-micro font-medium text-ink-9 rounded-md border border-line bg-surface hover:border-ink-9 hover:text-ink-12 transition-colors"
                        title="Gerar nova chave de API"
                      >
                        Nova chave
                      </button>
                      <button
                        onClick={() => setResetTarget(u)}
                        className="h-control-sm px-2.5 text-micro font-medium text-ink-9 rounded-md border border-line bg-surface hover:border-ink-9 hover:text-ink-12 transition-colors"
                        title={`Definir nova senha para ${u.nome}`}
                      >
                        Definir senha
                      </button>
                      <button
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

      {/* Guest memberships — users invited from another oficina */}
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
              <thead className="bg-surface-2 text-ink-7 text-meta uppercase tracking-widest">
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
  const [role, setRole] = useState<import('@/lib/api').UserRole>('mecanico')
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
      await import('@/lib/api').then((m) =>
        m.adicionarMembro({ email: email.trim().toLowerCase(), role }),
      )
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
            onChange={(e) => setRole(e.target.value as import('@/lib/api').UserRole)}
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
  target: import('@/lib/api').UsuarioResponse | null
  onClose: () => void
  onDone: () => void
}) {
  const [senha, setSenha] = useState('')
  const [confirma, setConfirma] = useState('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState<string | null>(null)

  // Reset form whenever the modal opens for a new target.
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
      // target is guaranteed non-null inside this submit handler (the
      // `if (!target) return null` above gates the modal render).
      await import('@/lib/api').then((m) => m.resetarSenhaUsuario(target!.id, senha))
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

// ─── Atividade tab ────────────────────────────────────────────────────────────

const ACTION_LABELS: Record<string, string> = {
  'os.created': 'OS criada',
  'os.started': 'OS iniciada',
  'os.completed': 'OS concluída',
  'os.paid': 'OS paga',
  'os.cancelled': 'OS cancelada',
  'os.status_changed': 'Status da OS alterado',
  'user.created': 'Usuário criado',
  'user.updated': 'Usuário alterado',
  'user.deleted': 'Usuário removido',
  'user.key_regenerated': 'Chave regenerada',
  'password.reset_requested': 'Solicitou redefinição de senha',
  'password.reset_used': 'Senha redefinida',
  'chat.message_sent': 'Mensagem enviada',
  'chat.template_sent': 'Template enviado',
  'membership.granted': 'Membro adicionado',
  'membership.revoked': 'Membro removido',
  'onboarding.dismissed': 'Onboarding fechado',
}

const fmtRelative = (iso: string): string => fmtDateBR(iso, 'relative')

function AtividadeTab({ me }: { me: OficinaMeResponse }) {
  const [entries, setEntries] = useState<import('@/lib/api').AuditLogEntry[]>([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState<string>('')
  // Email → nome lookup, populated once from listarUsuarios. The audit log
  // snapshots email/role at write time but not nome; resolving locally is
  // cheaper than backfilling a column on every audit row.
  const [nomeByEmail, setNomeByEmail] = useState<Record<string, string>>({})

  const isAdmin = me.user_role === 'admin'

  useEffect(() => {
    if (!isAdmin) {
      setLoading(false)
      return
    }
    setLoading(true)
    import('@/lib/api')
      .then((m) =>
        Promise.all([
          m.listarAuditLog({ limit: 200, action_prefix: filter || undefined }),
          m.listarUsuarios().catch(() => []),
        ]),
      )
      .then(([log, users]) => {
        setEntries(log)
        const map: Record<string, string> = {}
        for (const u of users) {
          if (u.email && u.nome) map[u.email.toLowerCase()] = u.nome
        }
        setNomeByEmail(map)
      })
      .finally(() => setLoading(false))
  }, [isAdmin, filter])

  if (!isAdmin) {
    return (
      <div className="text-body text-ink-7">
        Apenas administradores podem visualizar a atividade da oficina.
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <div>
        <div className={SECTION_TITLE}>Atividade recente</div>
        <div className={SECTION_SUB}>
          Quem fez o quê — últimas {entries.length} ações.
        </div>
      </div>

      <div className="flex gap-2 flex-wrap">
        {[
          ['', 'Tudo'],
          ['os.', 'OS'],
          ['user.', 'Usuários'],
        ].map(([k, l]) => (
          <button
            key={k}
            onClick={() => setFilter(k)}
            className={
              'h-control-sm px-3 text-caption rounded-full border transition-colors ' +
              (filter === k
                ? 'bg-ink-12 text-white border-ink-12'
                : 'bg-surface text-ink-9 border-line hover:bg-surface-2')
            }
          >
            {l}
          </button>
        ))}
      </div>

      {loading ? (
        <SkeletonTable rows={4} cols={4} />
      ) : entries.length === 0 ? (
        <EmptyState
          icon={EmptyIcon.activity}
          title="Nada por aqui ainda"
          description="As ações da equipe aparecem aqui assim que alguém criar, finalizar ou pagar uma OS."
          inline
        />
      ) : (
        <div className="border border-line rounded-md overflow-hidden">
          <table className="w-full text-body">
            <thead className="bg-surface-2 text-micro uppercase tracking-wide text-ink-7">
              <tr>
                <th className="text-left px-3 py-2 font-semibold">Quando</th>
                <th className="text-left px-3 py-2 font-semibold">Ator</th>
                <th className="text-left px-3 py-2 font-semibold">Ação</th>
                <th className="text-left px-3 py-2 font-semibold">Detalhe</th>
              </tr>
            </thead>
            <tbody>
              {entries.map((e) => {
                const meta = e.meta ?? {}
                const numero = (meta.numero as string | undefined) ?? null
                const detalhe = numero
                  ? `OS ${numero}`
                  : (meta.email as string | undefined) ??
                    e.target_id?.slice(0, 8) ??
                    ''
                return (
                  <tr key={e.id} className="border-t border-line-soft">
                    <td className="px-3 py-2 text-ink-7 whitespace-nowrap">
                      {fmtRelative(e.criado_em)}
                    </td>
                    <td className="px-3 py-2 text-ink-9">
                      {e.user_email ? (
                        <span title={e.user_email}>
                          {nomeByEmail[e.user_email.toLowerCase()] ?? e.user_email}
                        </span>
                      ) : (
                        <span className="text-ink-7">—</span>
                      )}
                    </td>
                    <td className="px-3 py-2 font-medium text-ink-12 whitespace-nowrap">
                      {ACTION_LABELS[e.action] ?? e.action}
                    </td>
                    <td className="px-3 py-2 text-ink-9">{detalhe}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

// ─── Page ─────────────────────────────────────────────────────────────────────

const SECTIONS_VALID: ReadonlySet<Section> = new Set([
  'oficina', 'fiscal', 'equipe', 'fornecedores', 'integracoes', 'conta', 'atividade',
])

function _initialSection(): Section {
  if (typeof window === 'undefined') return 'oficina'
  const tab = new URLSearchParams(window.location.search).get('tab')
  // Backwards-compat: old `?tab=usuarios` and `?tab=mecanicos` URLs land
  // on the new unified `equipe` tab so saved bookmarks / external links
  // keep working.
  if (tab === 'usuarios' || tab === 'mecanicos') return 'equipe'
  return (tab && SECTIONS_VALID.has(tab as Section) ? tab : 'oficina') as Section
}

export default function ConfiguracoesPage() {
  const [section, setSection] = useState<Section>(_initialSection)
  const [me, setMe] = useState<OficinaMeResponse | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    getMe().then(setMe).finally(() => setLoading(false))
  }, [])

  return (
    <div className="content" style={{ maxWidth: 1080 }}>
      <div className="page-header">
        <div>
          <h1 className="page-title">Configurações</h1>
          <p className="page-sub">Dados da oficina, equipe e integrações</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-[210px_1fr] gap-5">
        <nav
          aria-label="Seções de configurações"
          className="md:sticky md:top-6 md:self-start flex md:flex-col gap-0.5 overflow-x-auto md:overflow-visible -mx-4 px-4 md:mx-0 md:px-0 pb-2 md:pb-0 border-b md:border-0 border-line-soft"
        >
          {SECTIONS.map(([k, l]) => {
            const active = section === k
            return (
              <button
                key={k}
                onClick={() => setSection(k)}
                aria-current={active ? 'page' : undefined}
                className={
                  'shrink-0 md:shrink text-left px-3 h-9 md:h-10 inline-flex items-center text-body rounded-md transition-colors relative ' +
                  (active
                    ? 'bg-ink-12 text-white font-semibold shadow-sm'
                    : 'text-ink-9 hover:bg-surface-2 hover:text-ink-12 font-medium')
                }
              >
                {l}
              </button>
            )
          })}
        </nav>

        <div className="card p-5 md:p-7 min-h-[400px]">
          {loading || !me ? (
            <SkeletonForm rows={4} />
          ) : (
            <>
              {section === 'oficina' && <OficinaTab me={me} onSaved={setMe} />}
              {section === 'fiscal' && <FiscalTab me={me} onSaved={setMe} />}
              {section === 'equipe' && <UsuariosTab me={me} />}
              {section === 'atividade' && <AtividadeTab me={me} />}
              {section === 'fornecedores' && <FornecedoresTab />}
              {section === 'integracoes' && <IntegracoesTab me={me} onGoToFiscal={() => setSection('fiscal')} />}
              {section === 'conta' && <ContaTab me={me} onSaved={setMe} />}
            </>
          )}
        </div>
      </div>
    </div>
  )
}
