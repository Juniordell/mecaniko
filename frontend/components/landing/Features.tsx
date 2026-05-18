import { Reveal } from './Reveal'

type GlyphKind = 'os' | 'whats' | 'cot' | 'pix' | 'estoque' | 'lembrete' | 'multi' | 'ia'

function FeatureGlyph({ kind, color = '#1C1F23' }: { kind: GlyphKind; color?: string }) {
  const stroke = { stroke: color, strokeWidth: 1.5, fill: 'none', strokeLinecap: 'round' as const }
  switch (kind) {
    case 'os': return <svg width="28" height="28" viewBox="0 0 40 40"><rect x="6" y="5" width="22" height="30" rx="2" {...stroke}/><line x1="11" y1="13" x2="23" y2="13" {...stroke}/><line x1="11" y1="19" x2="23" y2="19" {...stroke}/><line x1="11" y1="25" x2="19" y2="25" {...stroke}/></svg>
    case 'whats': return <svg width="28" height="28" viewBox="0 0 40 40"><circle cx="20" cy="20" r="13" {...stroke}/><path d="M14 26l-2 4 4-2" {...stroke}/></svg>
    case 'cot': return <svg width="28" height="28" viewBox="0 0 40 40"><rect x="5" y="10" width="9" height="9" rx="1" {...stroke}/><rect x="16" y="10" width="9" height="9" rx="1" {...stroke}/><rect x="27" y="10" width="9" height="9" rx="1" {...stroke}/></svg>
    case 'pix': return <svg width="28" height="28" viewBox="0 0 40 40"><rect x="10" y="10" width="20" height="20" rx="2" {...stroke} transform="rotate(45 20 20)"/></svg>
    case 'estoque': return <svg width="28" height="28" viewBox="0 0 40 40"><rect x="6" y="14" width="10" height="10" rx="1" {...stroke}/><rect x="18" y="14" width="10" height="10" rx="1" {...stroke}/><rect x="12" y="26" width="10" height="10" rx="1" {...stroke}/><rect x="24" y="26" width="10" height="10" rx="1" {...stroke}/></svg>
    case 'lembrete': return <svg width="28" height="28" viewBox="0 0 40 40"><circle cx="20" cy="20" r="12" {...stroke}/><path d="M20 13 L20 20 L25 23" {...stroke}/></svg>
    case 'multi': return <svg width="28" height="28" viewBox="0 0 40 40"><rect x="6" y="6" width="11" height="11" rx="1" {...stroke}/><rect x="22" y="6" width="11" height="11" rx="1" {...stroke}/><rect x="6" y="22" width="11" height="11" rx="1" {...stroke}/><rect x="22" y="22" width="11" height="11" rx="1" {...stroke}/></svg>
    case 'ia': return <svg width="28" height="28" viewBox="0 0 40 40"><circle cx="20" cy="20" r="3" fill={color}/><circle cx="20" cy="20" r="8" {...stroke}/><circle cx="20" cy="20" r="13" {...stroke}/></svg>
    default: return null
  }
}

export function Features() {
  const items: { k: GlyphKind; t: string; d: string }[] = [
    { k: 'os', t: 'OS digital', d: 'Foto, voz e classificação. Abre uma OS em 30 segundos pelo celular.' },
    { k: 'whats', t: 'WhatsApp Business', d: 'Diagnóstico, orçamento, agendamento e lembrete no canal que o cliente já usa.' },
    { k: 'cot', t: 'Cotação automática', d: 'Cota peça em 3 a 5 fornecedores em paralelo. Histórico de preço por SKU.' },
    { k: 'pix', t: 'Pix e NFS-e', d: 'Cobrança gerada na aprovação. Nota fiscal sai automaticamente.' },
    { k: 'estoque', t: 'Estoque vivo', d: 'Entrada e saída em tempo real, ligado à OS. Curva ABC sem planilha.' },
    { k: 'lembrete', t: 'Lembrete automático', d: 'Cliente volta porque alguém lembrou. Régua de 30, 60 e 90 dias.' },
    { k: 'multi', t: 'Multi-loja', d: 'Visão consolidada de até 5 lojas: margem, faturamento e ranking.' },
    { k: 'ia', t: 'IA pró-oficina', d: 'Sugestão de itens, descrição técnica e classificação de urgência.' },
  ]
  return (
    <section className="section" id="features">
      <div className="container">
        <Reveal>
          <div style={{ textAlign: 'center', marginBottom: 56, maxWidth: 640, marginLeft: 'auto', marginRight: 'auto' }}>
            <div className="eyebrow" style={{ marginBottom: 16 }}><span className="dot"></span>Recursos</div>
            <h2 className="h1" style={{ marginBottom: 16 }}>Tudo que sua oficina precisa.</h2>
            <p className="lede">Oito ferramentas integradas em um só fluxo, desenhadas a partir de problemas reais que ouvimos no chão da oficina.</p>
          </div>
        </Reveal>
        <Reveal variant="stagger" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {items.map((it, i) => (
            <div key={i} className="card" style={{ padding: 24 }}>
              <div style={{ marginBottom: 20 }}><FeatureGlyph kind={it.k} /></div>
              <div className="h3" style={{ marginBottom: 8 }}>{it.t}</div>
              <div style={{ fontSize: 14, color: 'var(--body)', lineHeight: 1.55 }}>{it.d}</div>
            </div>
          ))}
        </Reveal>
      </div>
    </section>
  )
}

export function HowItWorks() {
  const steps = [
    { n: '01', t: 'Carro entra', d: 'O mecânico fotografa, descreve por voz. Mecaniko abre a OS automaticamente.' },
    { n: '02', t: 'Cotação dispara', d: 'Cada peça é cotada em 3 a 5 fornecedores. Você escolhe e pede com 1 clique.' },
    { n: '03', t: 'Cliente aprova', d: 'Orçamento item por item no WhatsApp. Aprovação em três toques. Pix gerado.' },
    { n: '04', t: 'NF + retorno', d: 'NFS-e emitida. Cliente entra na régua de 30, 60 e 90 dias.' },
  ]
  return (
    <section className="section" id="fluxo-quatro" style={{ background: 'var(--surface-2)' }}>
      <div className="container">
        <Reveal>
          <div style={{ textAlign: 'center', marginBottom: 56, maxWidth: 640, marginLeft: 'auto', marginRight: 'auto' }}>
            <div className="eyebrow" style={{ marginBottom: 16 }}><span className="dot"></span>Como funciona</div>
            <h2 className="h1" style={{ marginBottom: 16 }}>Quatro passos. Do box ao retorno.</h2>
          </div>
        </Reveal>
        <Reveal variant="stagger" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {steps.map((s, i) => (
            <div key={i} className="card" style={{ padding: 24 }}>
              <div className="num" style={{ fontSize: 13, color: 'var(--yellow-deep)', fontWeight: 600, marginBottom: 16 }}>{s.n}</div>
              <div className="h3" style={{ marginBottom: 8 }}>{s.t}</div>
              <div style={{ fontSize: 14, color: 'var(--body)', lineHeight: 1.55 }}>{s.d}</div>
            </div>
          ))}
        </Reveal>
      </div>
    </section>
  )
}

export function Industries() {
  const types = [
    { t: 'Mecânica geral', d: 'Motor, suspensão, freio.', boxes: '3-15 boxes' },
    { t: 'Auto-elétrica', d: 'Diagnóstico OBD integrado.', boxes: '2-6 boxes' },
    { t: 'Funilaria + pintura', d: 'Etapas com foto antes/depois.', boxes: '4-20 boxes' },
    { t: 'Centro automotivo', d: 'Multi-serviço e multi-mecânico.', boxes: '6-30 boxes' },
  ]
  return (
    <section className="section" id="industrias">
      <div className="container">
        <Reveal>
          <div style={{ textAlign: 'center', marginBottom: 48, maxWidth: 640, marginLeft: 'auto', marginRight: 'auto' }}>
            <div className="eyebrow" style={{ marginBottom: 16 }}><span className="dot"></span>Para quem é</div>
            <h2 className="h1" style={{ marginBottom: 16 }}>Quatro tipos de oficina.</h2>
            <p className="lede">Mecaniko serve oficinas formais de 2 a 30 boxes.</p>
          </div>
        </Reveal>
        <Reveal variant="stagger" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {types.map((it, i) => (
            <div key={i} className="card" style={{ padding: 24 }}>
              <div style={{ fontSize: 12, color: 'var(--mute)', marginBottom: 10 }}>{it.boxes}</div>
              <div className="h3" style={{ marginBottom: 8 }}>{it.t}</div>
              <div style={{ fontSize: 14, color: 'var(--body)' }}>{it.d}</div>
            </div>
          ))}
        </Reveal>
      </div>
    </section>
  )
}

function PillarIcon({ kind }: { kind: 'fast' | 'cloud' | 'oficina' }) {
  const stroke = { stroke: '#1C1F23', strokeWidth: 1.5, fill: 'none', strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const }
  if (kind === 'fast') {
    return (
      <svg width="24" height="24" viewBox="0 0 24 24">
        <path d="M13 3L4 14h7l-1 7 9-11h-7l1-7z" {...stroke} />
      </svg>
    )
  }
  if (kind === 'cloud') {
    return (
      <svg width="24" height="24" viewBox="0 0 24 24">
        <path d="M7 18a5 5 0 1 1 1-9.9A6 6 0 0 1 19 10a4 4 0 0 1 1 7.9" {...stroke} />
      </svg>
    )
  }
  return (
    <svg width="24" height="24" viewBox="0 0 24 24">
      <path d="M14.7 6.3a4 4 0 0 0 5 5L21 13l-7.5 7.5a2.83 2.83 0 1 1-4-4L17 9z" {...stroke} />
    </svg>
  )
}

export function Pillars() {
  const items = [
    { k: 'fast' as const, t: 'Fácil de aprender', d: 'Onboarding guiado por vídeo. O mecânico abre a primeira OS no mesmo dia, pelo celular.' },
    { k: 'cloud' as const, t: 'Rápido e confiável', d: 'Infra cloud com failover regional. Funciona até com 3G fraco no box.' },
    { k: 'oficina' as const, t: 'Feito para oficina', d: 'Cada feature foi desenhada com donos reais de oficina. Nada de jargão de TI.' },
  ]
  return (
    <section style={{ padding: '64px 0', borderTop: '1px solid var(--line)' }}>
      <div className="container">
        <Reveal variant="stagger" className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {items.map((it, i) => (
            <div key={i}>
              <div
                style={{
                  width: 40, height: 40, borderRadius: 8,
                  background: 'var(--surface-2)', border: '1px solid var(--line)',
                  display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                  marginBottom: 16,
                }}
              >
                <PillarIcon kind={it.k} />
              </div>
              <div className="h3" style={{ marginBottom: 8 }}>{it.t}</div>
              <div style={{ fontSize: 14, color: 'var(--body)', lineHeight: 1.55 }}>{it.d}</div>
            </div>
          ))}
        </Reveal>
      </div>
    </section>
  )
}
