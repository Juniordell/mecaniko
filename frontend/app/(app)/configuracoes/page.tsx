'use client'

import { useEffect, useState } from 'react'
import { getMe, patchMe, OficinaMeResponse } from '@/lib/api'

type Section = 'oficina' | 'fiscal' | 'equipe' | 'integracoes' | 'conta'

const SECTIONS: [Section, string][] = [
  ['oficina', 'Oficina'],
  ['fiscal', 'Fiscal e pagamento'],
  ['equipe', 'Equipe'],
  ['integracoes', 'Integrações'],
  ['conta', 'Conta'],
]

export default function ConfiguracoesPage() {
  const [section, setSection] = useState<Section>('oficina')
  const [me, setMe] = useState<OficinaMeResponse | null>(null)
  const [nome, setNome] = useState('')
  const [pixKey, setPixKey] = useState('')
  const [cnpj, setCnpj] = useState('')
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)

  useEffect(() => {
    getMe().then((data) => {
      setMe(data)
      setNome(data.nome)
      setPixKey(data.pix_key ?? '')
      setCnpj(data.cnpj ?? '')
    })
  }, [])

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setSaving(true)
    setSaved(false)
    try {
      const updated = await patchMe({ nome, pix_key: pixKey || null, cnpj: cnpj || null })
      setMe(updated)
      setSaved(true)
      setTimeout(() => setSaved(false), 3000)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="p-4 md:p-7 max-w-4xl">
      <div className="mb-6">
        <h1 className="text-[22px] font-bold text-gunmetal tracking-tight">Configurações</h1>
        <p className="text-[13px] text-mute mt-1">Dados da oficina, equipe e integrações</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-[200px_1fr] gap-6">
        {/* Section nav */}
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

        {/* Content */}
        {section === 'oficina' ? (
          <div className="bg-surface border border-line rounded-lg p-6 md:p-7">
            <div className="mb-5">
              <div className="text-[14px] font-semibold text-gunmetal">Dados da oficina</div>
              <div className="text-[12px] text-mute mt-0.5">Aparecem no orçamento e nas mensagens ao cliente.</div>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="flex flex-col gap-1.5">
                <label htmlFor="nome" className="text-xs font-semibold text-gunmetal">Nome da oficina</label>
                <input
                  id="nome"
                  value={nome}
                  onChange={(e) => setNome(e.target.value)}
                  className="h-[38px] px-3 bg-surface border border-line rounded-md text-sm text-gunmetal focus:outline-none focus:border-gunmetal focus:ring-[3px] focus:ring-gunmetal/6 transition-all"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="cnpj" className="text-xs font-semibold text-gunmetal">CNPJ</label>
                  <input
                    id="cnpj"
                    value={cnpj}
                    onChange={(e) => setCnpj(e.target.value)}
                    placeholder="11.999.999/0001-00"
                    className="h-[38px] px-3 bg-surface border border-line rounded-md text-sm text-gunmetal placeholder:text-faint focus:outline-none focus:border-gunmetal focus:ring-[3px] focus:ring-gunmetal/6 transition-all"
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-semibold text-gunmetal">Inscrição Estadual</label>
                  <input
                    placeholder="000.000.000.000"
                    className="h-[38px] px-3 bg-surface border border-line rounded-md text-sm text-gunmetal placeholder:text-faint focus:outline-none focus:border-gunmetal focus:ring-[3px] focus:ring-gunmetal/6 transition-all"
                  />
                </div>
              </div>

              <hr className="border-line-soft" />
              <div className="text-[14px] font-semibold text-gunmetal">Recebimento</div>

              <div className="flex flex-col gap-1.5">
                <label htmlFor="pix_key" className="text-xs font-semibold text-gunmetal">Chave Pix</label>
                <input
                  id="pix_key"
                  value={pixKey}
                  onChange={(e) => setPixKey(e.target.value)}
                  placeholder="CPF, CNPJ, e-mail ou telefone"
                  className="h-[38px] px-3 bg-surface border border-line rounded-md text-sm text-gunmetal placeholder:text-faint focus:outline-none focus:border-gunmetal focus:ring-[3px] focus:ring-gunmetal/6 transition-all"
                />
                <span className="text-[11px] text-mute">CPF, CNPJ, e-mail, telefone ou aleatória.</span>
              </div>

              <div className="flex items-center gap-3 justify-end pt-2 border-t border-line-soft">
                {saved && <span className="text-[13px] text-green">Configurações salvas!</span>}
                <button
                  type="submit"
                  disabled={saving}
                  className="h-9 px-4 bg-gunmetal text-white text-[13px] font-semibold rounded-md hover:bg-black transition-colors disabled:opacity-50"
                >
                  {saving ? 'Salvando…' : 'Salvar alterações'}
                </button>
              </div>
            </form>
          </div>
        ) : (
          <div className="bg-surface border border-line rounded-lg flex items-center justify-center py-16 text-mute text-[13px]">
            Em construção · em breve.
          </div>
        )}
      </div>
    </div>
  )
}
