import { useState } from 'react'
import { testNFSe, testWhatsApp } from '@/lib/api'

export function TestWhatsAppPanel({ defaultPhone }: { defaultPhone?: string }) {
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
        type="button"
        onClick={() => setOpen(true)}
        className="flex items-center gap-1.5 h-control-touch md:h-control px-3 border border-line bg-surface text-ink-12 text-caption font-medium rounded-md hover:border-ink-12 transition-colors"
      >
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
          <path d="M22 2 11 13" />
          <path d="m22 2-7 20-4-9-9-4Z" />
        </svg>
        Testar envio
      </button>
    )
  }

  return (
    <div className="w-full bg-surface-2 border border-line rounded-lg p-3 space-y-2.5">
      <p className="text-micro font-semibold text-ink-7 uppercase">Enviar teste</p>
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
          type="button"
          onClick={send}
          disabled={sending}
          className="h-control-lg px-4 bg-ink-12 text-white text-caption font-semibold rounded-md hover:bg-ink-12 transition-colors disabled:opacity-50 shrink-0"
        >
          {sending ? 'Enviando...' : 'Enviar'}
        </button>
        <button
          type="button"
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

export function TestNFSePanel({ disabled }: { disabled: boolean }) {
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
        type="button"
        onClick={send}
        disabled={disabled || sending}
        title={disabled ? 'Configure FOCUS_NFE_TOKEN e os dados fiscais primeiro' : ''}
        className="flex items-center gap-1.5 h-control-touch md:h-control px-3 border border-line bg-surface text-ink-12 text-caption font-medium rounded-md hover:border-ink-12 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
      >
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <polyline points="20 6 9 17 4 12" />
        </svg>
        {sending ? 'Emitindo...' : 'Testar emissão'}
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
            <p className="text-micro mt-1 opacity-75">Modo homologação, nota não vale fiscalmente.</p>
          )}
        </div>
      )}
    </div>
  )
}
