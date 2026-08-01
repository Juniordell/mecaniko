'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { criarOS, getVeiculoByPlaca, type VeiculoHistorico } from '@/lib/api'
import { useToast } from '@/components/primitives/Toast'
import { fmtDateBR } from '@/components/primitives/Design'
import { PageShell } from '@/components/primitives/Layout'
import { FieldGrid, FormAlert, SettingsSection } from '@/components/primitives/Form'
import { FormField } from '@/components/primitives/FormField'
import { Button } from '@/components/primitives/Button'
import { PhoneInput, PlateInput } from '@/components/primitives/MaskedInputs'

export default function NovaOSPage() {
  const router = useRouter()
  const toast = useToast()
  const [form, setForm] = useState({
    nome_cliente: '',
    telefone_cliente: '',
    placa: '',
    marca: '',
    modelo: '',
    ano: new Date().getFullYear(),
    cor: '',
    quilometragem: '',
    descricao: '',
  })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [veiculoKnown, setVeiculoKnown] = useState<VeiculoHistorico | null>(null)
  const [placaLookupBusy, setPlacaLookupBusy] = useState(false)

  // Debounced placa lookup. When the user types a placa that matches a
  // vehicle in this oficina, autofill marca/modelo/ano/cor + cliente
  // contact, and surface "veículo conhecido" so the recepcionista sees
  // they're booking a repeat customer.
  useEffect(() => {
    const clean = form.placa.toUpperCase().replace(/[^A-Z0-9]/g, '')
    if (clean.length < 7) {
      setVeiculoKnown(null)
      return
    }
    setPlacaLookupBusy(true)
    const handle = setTimeout(async () => {
      try {
        const v = await getVeiculoByPlaca(clean)
        if (v) {
          setVeiculoKnown(v)
          setForm((prev) => ({
            ...prev,
            // Only overwrite when the field is empty — never trample what
            // the user is actively editing.
            marca: prev.marca || v.marca,
            modelo: prev.modelo || v.modelo,
            ano: prev.ano && prev.ano !== new Date().getFullYear() ? prev.ano : v.ano,
            cor: prev.cor || (v.cor ?? ''),
            nome_cliente: prev.nome_cliente || v.cliente_nome,
            telefone_cliente: prev.telefone_cliente || v.cliente_telefone,
          }))
        } else {
          setVeiculoKnown(null)
        }
      } catch {
        // Lookup is best-effort. Network/server failure shouldn't block
        // the form — user can still type marca/modelo manually.
        setVeiculoKnown(null)
      } finally {
        setPlacaLookupBusy(false)
      }
    }, 400)
    return () => clearTimeout(handle)
  }, [form.placa])

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
    setForm((prev) => ({ ...prev, [k]: k === 'ano' ? Number(e.target.value) : e.target.value }))
  const setValue = (k: keyof typeof form) => (value: string) =>
    setForm((prev) => ({ ...prev, [k]: value }))

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError(null)
    try {
      const { nome_cliente, descricao, cor, quilometragem, placa, ...rest } = form
      const body: Record<string, unknown> = {
        ...rest,
        placa: placa.toUpperCase().replace(/[^A-Z0-9]/g, ''),
      }
      if (nome_cliente) body.nome_cliente = nome_cliente
      if (descricao) body.descricao = descricao
      if (cor.trim()) body.cor = cor.trim()
      if (quilometragem) {
        const km = Number(quilometragem)
        if (Number.isFinite(km) && km >= 0) body.quilometragem = km
      }
      const os = await criarOS(body as Parameters<typeof criarOS>[0])
      toast.success('OS criada', `Nº ${os.numero}`)
      router.push(`/os/${os.id}`)
    } catch {
      setError('Não deu pra criar a OS. Confira os dados e tente de novo.')
      setLoading(false)
    }
  }

  return (
    <PageShell
      title="Nova Ordem de Serviço"
      subtitle="Preencha cliente, veículo e diagnóstico inicial. Os itens entram depois."
      maxWidth="max-w-2xl"
      actions={
        <Button type="button" variant="ghost" size="sm" onClick={() => router.back()}>
          Voltar
        </Button>
      }
    >
      <form onSubmit={submit}>
        <div className="card card__body space-y-6">
          <SettingsSection
            title="Cliente"
            description="Use o WhatsApp que a oficina vai usar para orçamento, aprovação e cobrança."
            className="mb-0"
          >
            <FieldGrid cols={2}>
              <FormField label="Nome" optional>
                <input
                  className="input"
                  placeholder="João da Silva"
                  value={form.nome_cliente}
                  onChange={set('nome_cliente')}
                  autoComplete="name"
                />
              </FormField>
              <FormField label="WhatsApp">
                <PhoneInput
                  value={form.telefone_cliente}
                  onChange={setValue('telefone_cliente')}
                  required
                />
              </FormField>
            </FieldGrid>
          </SettingsSection>

          <div className="divider" />

          <SettingsSection
            title="Veículo"
            description="A placa busca histórico da oficina e preenche o que já for conhecido."
            className="mb-0"
          >
            <FormField
              label="Placa"
              hint={
                veiculoKnown
                  ? undefined
                  : placaLookupBusy
                    ? 'Buscando histórico...'
                    : 'Mercosul ou padrão antigo. Se a oficina já atendeu este veículo, marca e modelo aparecem automaticamente.'
              }
            >
              <PlateInput
                className="max-w-[220px] font-mono"
                value={form.placa}
                onChange={setValue('placa')}
                required
              />
            </FormField>

            {veiculoKnown && (
              <div
                className="mb-4 flex items-start gap-2 rounded-md border border-green-deep/15 bg-green-soft p-2.5"
                role="status"
                aria-live="polite"
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="mt-0.5 shrink-0 text-green-deep" aria-hidden="true">
                  <polyline points="20 6 9 17 4 12" />
                </svg>
                <div className="text-micro leading-tight text-green-deep">
                  <span className="font-semibold">Veículo conhecido:</span>{' '}
                  {veiculoKnown.marca} {veiculoKnown.modelo} {veiculoKnown.ano} ·{' '}
                  {veiculoKnown.total_visitas} {veiculoKnown.total_visitas === 1 ? 'OS' : 'OS'}
                  {veiculoKnown.ultima_visita && (
                    <>{' '}· última visita {fmtDateBR(veiculoKnown.ultima_visita, 'short')}</>
                  )}
                  . Dados do cliente preenchidos.
                </div>
              </div>
            )}

            <FieldGrid cols={2}>
              <FormField label="Marca">
                <input
                  className="input"
                  placeholder="Fiat"
                  value={form.marca}
                  onChange={set('marca')}
                  required
                />
              </FormField>
              <FormField label="Modelo">
                <input
                  className="input"
                  placeholder="Uno"
                  value={form.modelo}
                  onChange={set('modelo')}
                  required
                />
              </FormField>
            </FieldGrid>

            <FieldGrid cols={3}>
              <FormField label="Ano">
                <input
                  type="number"
                  inputMode="numeric"
                  min={1900}
                  max={new Date().getFullYear() + 1}
                  className="input"
                  value={form.ano}
                  onChange={set('ano')}
                />
              </FormField>
              <FormField label="Cor" optional>
                <input
                  className="input"
                  placeholder="Prata"
                  value={form.cor}
                  onChange={set('cor')}
                />
              </FormField>
              <FormField label="Quilometragem" optional>
                <input
                  className="input"
                  type="number"
                  inputMode="numeric"
                  min="0"
                  placeholder="84500"
                  value={form.quilometragem}
                  onChange={set('quilometragem')}
                />
              </FormField>
            </FieldGrid>
          </SettingsSection>

          <div className="divider" />

          <SettingsSection
            title="Diagnóstico inicial"
            description="Registre o que o cliente relatou. A equipe detalha itens e valores na OS."
            className="mb-0"
          >
            <FormField label="Descrição do relato" optional>
              <textarea
                className="textarea"
                placeholder="Cliente relatou barulho ao frear pela manhã..."
                value={form.descricao}
                onChange={set('descricao')}
              />
            </FormField>
          </SettingsSection>

          {error && <FormAlert tone="danger">{error}</FormAlert>}

          <div className="flex items-center justify-end gap-2 border-t border-line-soft pt-4">
            <Button type="button" variant="ghost" onClick={() => router.back()}>
              Cancelar
            </Button>
            <Button type="submit" variant="primary" loading={loading}>
              {loading ? 'Criando...' : 'Criar OS'}
            </Button>
          </div>
        </div>
      </form>
    </PageShell>
  )
}
