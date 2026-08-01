'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import {
  getMe,
  patchMe,
  getIntegrationsStatus,
  uploadLogo,
  deleteLogo,
  OficinaMeResponse,
  IntegrationsStatus,
} from '@/lib/api'
import {
  SkeletonForm,
  SkeletonIntegrations,
} from '@/components/primitives/Skeleton'
import { useConfirm } from '@/components/primitives/Confirm'
import { FieldGrid, FormAlert } from '@/components/primitives/Form'
import { FormField } from '@/components/primitives/FormField'
import { PageShell } from '@/components/primitives/Layout'
import { CepInput, CnpjInput } from '@/components/primitives/MaskedInputs'
import { IntegrationCard, type IntegrationStatus } from '@/components/configuracoes/IntegrationCard'
import { TestNFSePanel, TestWhatsAppPanel } from '@/components/configuracoes/IntegrationTestPanels'
import { SettingsSaveRow } from '@/components/configuracoes/SettingsSaveRow'
import { FornecedoresTab } from '@/components/configuracoes/FornecedoresTab'
import { ContaTab } from '@/components/configuracoes/ContaTab'
import { AtividadeTab } from '@/components/configuracoes/AtividadeTab'
import { UsuariosTab } from '@/components/configuracoes/UsuariosTab'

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
              className="btn btn--danger-quiet btn--sm self-start"
            >
              Remover logo
            </button>
          )}
        </div>
      </div>

      {err && <FormAlert tone="danger" className="mt-2">{err}</FormAlert>}
    </div>
  )
}

function OficinaTab({ me, onSaved, onDirtyChange }: { me: OficinaMeResponse; onSaved: (m: OficinaMeResponse) => void; onDirtyChange?: (d: boolean) => void }) {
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

  const diasNow = Array.from(diasSet).sort().join(',')
  const diasInit = (me.dias_funcionamento ?? '1,2,3,4,5,6').split(',').map((d) => d.trim()).filter(Boolean).sort().join(',')
  const dirty =
    nome !== me.nome || cnpj !== (me.cnpj ?? '') || endereco !== (me.endereco ?? '') ||
    cidade !== (me.cidade ?? '') || estado !== (me.estado ?? '') || cep !== (me.cep ?? '') ||
    horarioInicio !== (me.horario_inicio ?? '08:00') || horarioFim !== (me.horario_fim ?? '18:00') ||
    diasNow !== diasInit
  useEffect(() => {
    onDirtyChange?.(dirty)
    return () => onDirtyChange?.(false)
  }, [dirty, onDirtyChange])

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
      <FormField label="Nome da oficina">
        <input value={nome} onChange={e => setNome(e.target.value)} className="input" required />
      </FormField>
      <FormField label="CNPJ">
        <CnpjInput
          value={cnpj}
          onChange={setCnpj}
          autoComplete="off"
        />
      </FormField>

      <hr className="border-line-soft" />

      <div>
        <p className={SECTION_TITLE}>Endereço</p>
        <p className={SECTION_SUB}>Usado em recibos, NFS-e e templates de WhatsApp.</p>
      </div>
      <FormField label="Logradouro e número">
        <input value={endereco} onChange={e => setEndereco(e.target.value)} placeholder="Rua das Pedras, 123, Centro" className="input" />
      </FormField>
      <div className="grid grid-cols-1 md:grid-cols-[2fr_1fr_1fr] gap-3">
        <FormField label="Cidade">
          <input
            value={cidade}
            onChange={e => setCidade(e.target.value)}
            placeholder="Porto Alegre"
            autoComplete="address-level2"
            className="input"
          />
        </FormField>
        <FormField label="UF">
          <input
            value={estado}
            onChange={e => setEstado(e.target.value.toUpperCase().slice(0, 2))}
            placeholder="RS"
            maxLength={2}
            autoComplete="address-level1"
            className="input uppercase"
          />
        </FormField>
        <FormField label="CEP">
          <CepInput
            value={cep}
            onChange={setCep}
          />
        </FormField>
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
        <FormField label="Abre às">
          <input
            type="time"
            value={horarioInicio}
            onChange={(e) => setHorarioInicio(e.target.value)}
            className="input"
          />
        </FormField>
        <FormField label="Fecha às">
          <input
            type="time"
            value={horarioFim}
            onChange={(e) => setHorarioFim(e.target.value)}
            className="input"
          />
        </FormField>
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
                  'h-control-touch md:h-control min-w-control-touch px-2.5 text-caption font-semibold rounded-mk-md border transition-colors ' +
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
      <SettingsSaveRow saving={saving} saved={saved} error={error} />
    </form>
  )
}

// ─── Fiscal e pagamento tab ──────────────────────────────────────────────────

const NFSE_OPTIONS = [
  { value: '', label: 'Não configurado' },
  { value: 'focus_nfe', label: 'Focus NFe (recomendado)' },
  { value: 'nfse_nacional_direto', label: 'NFS-e Nacional direto (gov.br)' },
]

function FiscalTab({ me, onSaved, onDirtyChange }: { me: OficinaMeResponse; onSaved: (m: OficinaMeResponse) => void; onDirtyChange?: (d: boolean) => void }) {
  const [pixKey, setPixKey] = useState(me.pix_key ?? '')
  const [nfse, setNfse] = useState(me.nfse_provider ?? '')
  const [inscricao, setInscricao] = useState(me.inscricao_municipal ?? '')
  const [ibge, setIbge] = useState(me.municipio_codigo_ibge ?? '')
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [error, setError] = useState('')

  const dirty =
    pixKey !== (me.pix_key ?? '') || nfse !== (me.nfse_provider ?? '') ||
    inscricao !== (me.inscricao_municipal ?? '') || ibge !== (me.municipio_codigo_ibge ?? '')
  useEffect(() => {
    onDirtyChange?.(dirty)
    return () => onDirtyChange?.(false)
  }, [dirty, onDirtyChange])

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
      <FormField label="Chave Pix" hint="CPF, CNPJ, e-mail, telefone ou chave aleatória.">
        <input
          value={pixKey}
          onChange={e => setPixKey(e.target.value)}
          placeholder="CPF, CNPJ, e-mail ou telefone"
          className="input"
        />
      </FormField>
      <hr className="border-line-soft" />
      <div>
        <p className={SECTION_TITLE}>Nota Fiscal de Serviço (NFSe)</p>
        <p className={SECTION_SUB}>Dados fiscais necessários para emitir NFS-e via Focus NFe.</p>
      </div>
      <FormField label="Provedor NFSe">
        <select value={nfse} onChange={e => setNfse(e.target.value)} className="select cursor-pointer">
          {NFSE_OPTIONS.map(o => (
            <option key={o.value} value={o.value}>{o.label}</option>
          ))}
        </select>
      </FormField>
      <FieldGrid cols={2}>
        <FormField label="Inscrição Municipal" hint="Número da IM emitido pela prefeitura.">
          <input
            value={inscricao}
            onChange={e => setInscricao(e.target.value)}
            placeholder="999999"
            inputMode="numeric"
            autoComplete="off"
            className="input"
          />
        </FormField>
        <FormField
          label="Código IBGE do município"
          hint={
            <>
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
            </>
          }
        >
          <input
            value={ibge}
            onChange={e => setIbge(e.target.value)}
            placeholder="4314902 (Porto Alegre)"
            className="input"
            inputMode="numeric"
            autoComplete="off"
            maxLength={7}
          />
        </FormField>
      </FieldGrid>
      <div className="bg-surface-2 border border-line rounded-mk-md p-3 text-caption text-ink-7 leading-relaxed">
        <strong className="text-ink-12">Emissão de nota fiscal:</strong> ainda não está ativa.
        Preencha os dados fiscais acima — assim que a emissão automática de NFS-e for
        liberada para a sua oficina, cada OS paga gerará a nota sozinha. Por enquanto, o
        pagamento é registrado normalmente, mas sem nota fiscal.
      </div>
      <SettingsSaveRow saving={saving} saved={saved} error={error} />
    </form>
  )
}

// ─── Integrações tab ────────────────────────────────────────────────────────

function IntegracoesTab({ me, onGoToFiscal }: { me: OficinaMeResponse; onGoToFiscal: () => void }) {
  const [status, setStatus] = useState<IntegrationsStatus | null>(null)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)

  useEffect(() => {
    getIntegrationsStatus()
      .then(setStatus)
      .catch((err) => setLoadError(err instanceof Error ? err.message : String(err)))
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
      {loadError && <FormAlert tone="danger">{loadError}</FormAlert>}

      <div className="space-y-3">
        {/* WhatsApp */}
        <IntegrationCard
          icon={
            <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
              <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 0 1-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 0 1-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 0 1 2.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0 0 12.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 0 0 5.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 0 0-3.48-8.413Z" />
            </svg>
          }
          iconBg="var(--integration-whatsapp)"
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
          iconBg="var(--integration-nfse)"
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
          iconBg="var(--integration-pix)"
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
        <p className="text-micro font-semibold text-ink-7 uppercase mb-3">Em breve</p>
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
            iconBg="var(--integration-google)"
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
            iconBg="var(--integration-email)"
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
            iconBg="var(--integration-stripe)"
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
  const confirm = useConfirm()
  const [section, setSection] = useState<Section>(_initialSection)
  const [me, setMe] = useState<OficinaMeResponse | null>(null)
  const [loading, setLoading] = useState(true)
  // Live dirty flag for the active editable tab. Read synchronously at
  // tab-switch time so we can warn before the tab unmounts and its edits
  // are discarded.
  const dirtyRef = useRef(false)
  const onDirtyChange = useCallback((d: boolean) => { dirtyRef.current = d }, [])

  useEffect(() => {
    getMe().then(setMe).finally(() => setLoading(false))
  }, [])

  // Reflect the active tab in the URL (?tab=) so back/forward + deep links
  // and refreshes land on the same section.
  useEffect(() => {
    if (typeof window === 'undefined') return
    const url = new URL(window.location.href)
    if (url.searchParams.get('tab') !== section) {
      url.searchParams.set('tab', section)
      window.history.replaceState(null, '', url)
    }
  }, [section])

  useEffect(() => {
    function onPop() { setSection(_initialSection()) }
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [])

  const selectSection = useCallback(async (k: Section) => {
    if (k === section) return
    if (dirtyRef.current) {
      const ok = await confirm({
        title: 'Descartar alterações?',
        message: 'Você tem alterações não salvas nesta aba. Se sair agora, elas serão perdidas.',
        confirmLabel: 'Descartar',
        cancelLabel: 'Continuar editando',
        variant: 'danger',
      })
      if (!ok) return
    }
    dirtyRef.current = false
    setSection(k)
  }, [section, confirm])

  return (
    <PageShell
      title="Configurações"
      subtitle="Dados da oficina, equipe e integrações"
      maxWidth="max-w-6xl"
    >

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
                onClick={() => void selectSection(k)}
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
              {section === 'oficina' && <OficinaTab me={me} onSaved={setMe} onDirtyChange={onDirtyChange} />}
              {section === 'fiscal' && <FiscalTab me={me} onSaved={setMe} onDirtyChange={onDirtyChange} />}
              {section === 'equipe' && <UsuariosTab me={me} />}
              {section === 'atividade' && <AtividadeTab me={me} />}
              {section === 'fornecedores' && <FornecedoresTab />}
              {section === 'integracoes' && <IntegracoesTab me={me} onGoToFiscal={() => void selectSection('fiscal')} />}
              {section === 'conta' && <ContaTab me={me} onSaved={setMe} />}
            </>
          )}
        </div>
      </div>
    </PageShell>
  )
}
