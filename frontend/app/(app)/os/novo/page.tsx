'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { criarOS, getVeiculoByPlaca, type VeiculoHistorico } from '@/lib/api'
import { useToast } from '@/components/primitives/Toast'
import { fmtDateBR } from '@/components/primitives/Design'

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

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError(null)
    try {
      const { nome_cliente, descricao, cor, quilometragem, ...rest } = form
      const body: Record<string, unknown> = { ...rest }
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
    } catch (err) {
      setError(String(err))
      setLoading(false)
    }
  }

  const inputCls = 'h-control-lg px-3 bg-surface border border-line rounded-md text-sm text-ink-12 placeholder:text-ink-7 focus:outline-none focus:border-ink-12 focus:ring-2 focus:ring-ink-12/10 transition-all w-full'

  return (
    <div className="p-4 md:p-7 max-w-2xl">
      <button
        onClick={() => router.back()}
        className="flex items-center gap-1.5 h-control-touch md:h-control px-2.5 text-xs text-ink-9 border border-line bg-surface rounded-md hover:border-ink-12 hover:text-ink-12 transition-colors mb-5"
      >
        <svg width="12" height="12" viewBox="0 0 14 14" fill="none">
          <path d="M9 3l-4 4 4 4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"/>
        </svg>
        Voltar
      </button>

      <div className="mb-6">
        <h1 className="text-h1 font-bold text-ink-12 tracking-tight">Nova Ordem de Serviço</h1>
        <p className="text-body text-ink-7 mt-1">Preencha os dados do cliente e do veículo. Você adiciona itens depois.</p>
      </div>

      <form onSubmit={submit}>
        <div className="bg-surface border border-line rounded-lg p-6 md:p-7 space-y-4">

          {/* Cliente */}
          <div className="text-micro font-semibold text-ink-7 uppercase tracking-wider mb-1">Cliente</div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-semibold text-ink-12">
                Nome <span className="text-ink-7 font-normal">(opcional)</span>
              </label>
              <input className={inputCls} placeholder="João da Silva" value={form.nome_cliente} onChange={set('nome_cliente')} />
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-semibold text-ink-12">WhatsApp</label>
              <input
                className={inputCls}
                placeholder="+55 51 99999-9999"
                value={form.telefone_cliente}
                onChange={set('telefone_cliente')}
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                required
              />
            </div>
          </div>

          <hr className="border-line-soft" />

          {/* Veículo */}
          <div className="text-micro font-semibold text-ink-7 uppercase tracking-wider mb-1 mt-1">Veículo</div>
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-semibold text-ink-12">Placa</label>
            <input
              className={`${inputCls} max-w-[220px] font-mono uppercase tracking-wider`}
              placeholder="ABC-1234 ou ABC1D23"
              value={form.placa}
              onChange={set('placa')}
              required
              autoComplete="off"
              autoCapitalize="characters"
              aria-label="Placa do veículo"
            />
            {veiculoKnown ? (
              <div
                className="flex items-start gap-2 p-2.5 bg-green-soft border border-green-deep/15 rounded-md"
                role="status"
                aria-live="polite"
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="text-green-deep mt-0.5 shrink-0">
                  <polyline points="20 6 9 17 4 12" />
                </svg>
                <div className="text-micro text-green-deep leading-tight">
                  <span className="font-semibold">Veículo conhecido:</span>{' '}
                  {veiculoKnown.marca} {veiculoKnown.modelo} {veiculoKnown.ano} ·{' '}
                  {veiculoKnown.total_visitas} {veiculoKnown.total_visitas === 1 ? 'OS' : 'OS'}
                  {veiculoKnown.ultima_visita && (
                    <>{' '}· última visita {fmtDateBR(veiculoKnown.ultima_visita, 'short')}</>
                  )}
                  . Dados do cliente preenchidos.
                </div>
              </div>
            ) : placaLookupBusy ? (
              <span className="text-micro text-ink-7">Buscando histórico…</span>
            ) : (
              <span className="text-micro text-ink-7">Mercosul ou padrão antigo. Se a oficina já atendeu este veículo, marca/modelo aparecem automaticamente.</span>
            )}
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-semibold text-ink-12">Marca</label>
              <input className={inputCls} placeholder="Fiat" value={form.marca} onChange={set('marca')} required />
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-semibold text-ink-12">Modelo</label>
              <input className={inputCls} placeholder="Uno" value={form.modelo} onChange={set('modelo')} required />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-4">
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-semibold text-ink-12">Ano</label>
              <select className={inputCls} value={form.ano} onChange={set('ano')}>
                {Array.from({ length: 8 }, (_, i) => new Date().getFullYear() + 1 - i).map((y) => (
                  <option key={y} value={y}>{y}</option>
                ))}
              </select>
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-semibold text-ink-12">Cor <span className="text-ink-7 font-normal">(opcional)</span></label>
              <input className={inputCls} placeholder="Prata" value={form.cor} onChange={set('cor')} />
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-semibold text-ink-12">Quilometragem <span className="text-ink-7 font-normal">(opcional)</span></label>
              <input
                className={inputCls}
                type="number"
                inputMode="numeric"
                min="0"
                placeholder="84500"
                value={form.quilometragem}
                onChange={set('quilometragem')}
              />
            </div>
          </div>

          <hr className="border-line-soft" />

          {/* Diagnóstico inicial */}
          <div className="text-micro font-semibold text-ink-7 uppercase tracking-wider mb-1 mt-1">Diagnóstico inicial</div>
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-semibold text-ink-12">Descrição do que o cliente relatou</label>
            <textarea
              className="px-3 py-2.5 bg-surface border border-line rounded-md text-sm text-ink-12 placeholder:text-ink-7 focus:outline-none focus:border-ink-12 focus:ring-2 focus:ring-ink-12/10 transition-all w-full resize-vertical min-h-[80px]"
              placeholder="Cliente relatou barulho ao frear pela manhã…"
              value={form.descricao}
              onChange={set('descricao')}
            />
          </div>

          {error && <p className="text-xs text-red">{error}</p>}

          <div className="flex items-center gap-2 justify-end pt-2 border-t border-line-soft">
            <button type="button" onClick={() => router.back()} className="h-control-lg px-4 border border-line bg-surface text-body font-medium text-ink-12 rounded-md hover:border-ink-12 transition-colors">
              Cancelar
            </button>
            <button type="submit" disabled={loading} className="h-control-lg px-4 bg-ink-12 text-white text-body font-semibold rounded-md hover:bg-ink-12 transition-colors disabled:opacity-50">
              {loading ? 'Criando…' : 'Criar OS →'}
            </button>
          </div>
        </div>
      </form>
    </div>
  )
}
