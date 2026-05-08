'use client'

import { useState } from 'react'
import { Reveal } from './Reveal'

function Slider({ label, value, min, max, step, onChange, format }: {
  label: string; value: number; min: number; max: number; step: number
  onChange: (v: number) => void; format?: (v: number) => string
}) {
  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
        <div style={{ fontSize: 13, color: 'var(--body)' }}>{label}</div>
        <div className="num" style={{ fontSize: 14, fontWeight: 600, color: 'var(--gunmetal)' }}>
          {format ? format(value) : value}
        </div>
      </div>
      <input type="range" min={min} max={max} step={step} value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        style={{ width: '100%', accentColor: 'var(--yellow-deep)' }} />
    </div>
  )
}

export function ROICalculator() {
  const [boxes, setBoxes] = useState(6)
  const [tickets, setTickets] = useState(80)
  const [ticket, setTicket] = useState(620)

  const monthlyRevenue = tickets * ticket
  const cotaSaving = Math.round(monthlyRevenue * 0.045)
  const flowSaving = Math.round(monthlyRevenue * 0.035)
  const retornoSaving = Math.round(8 * ticket)
  const total = cotaSaving + flowSaving + retornoSaving
  const fmt = (n: number) => 'R$ ' + n.toLocaleString('pt-BR')

  return (
    <section className="section" id="roi">
      <div className="container">
        <Reveal>
          <div style={{ textAlign: 'center', marginBottom: 48, maxWidth: 640, marginLeft: 'auto', marginRight: 'auto' }}>
            <div className="eyebrow" style={{ marginBottom: 16 }}><span className="dot"></span>Calculadora de ROI</div>
            <h2 className="h1" style={{ marginBottom: 16 }}>Veja o impacto na sua oficina.</h2>
            <p className="lede">Estimativa conservadora baseada em benchmarks do setor automotivo brasileiro.</p>
          </div>
        </Reveal>
        <Reveal delay={80}>
        <div className="card grid grid-cols-1 md:grid-cols-2" style={{ overflow: 'hidden' }}>
          <div className="border-b border-line md:border-b-0 md:border-r" style={{ padding: 24 }}>
            <div style={{ fontSize: 13, color: 'var(--mute)', marginBottom: 24 }}>Sua oficina hoje</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
              <Slider label="Boxes ativos" value={boxes} min={2} max={20} step={1} onChange={setBoxes} />
              <Slider label="OS por mês" value={tickets} min={20} max={300} step={5} onChange={setTickets} />
              <Slider label="Ticket médio" value={ticket} min={200} max={2000} step={20} onChange={setTicket} format={fmt} />
            </div>
          </div>
          <div style={{ padding: 32, background: 'var(--surface-2)' }}>
            <div style={{ fontSize: 13, color: 'var(--mute)', marginBottom: 24 }}>Estimativa em 30 dias</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginBottom: 24 }}>
              {([
                { l: 'Margem · cotação', v: cotaSaving },
                { l: 'Throughput · OS digital', v: flowSaving },
                { l: 'Retorno 90 dias', v: retornoSaving },
              ] as const).map((r, i) => (
                <div key={i} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 14 }}>
                  <div style={{ color: 'var(--body)' }}>{r.l}</div>
                  <div className="num" style={{ fontWeight: 600, color: 'var(--gunmetal)' }}>+{fmt(r.v)}</div>
                </div>
              ))}
            </div>
            <div style={{ paddingTop: 18, borderTop: '1px solid var(--line)', display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
              <div style={{ fontSize: 13, color: 'var(--mute)' }}>Total recuperado</div>
              <div className="num" style={{ fontSize: 28, fontWeight: 700, color: 'var(--gunmetal)' }}>{fmt(total)}</div>
            </div>
          </div>
        </div>
        </Reveal>
      </div>
    </section>
  )
}

export function Security() {
  return (
    <section className="section" style={{ background: 'var(--surface-2)' }}>
      <div className="container">
        <Reveal>
          <div style={{ textAlign: 'center', marginBottom: 48, maxWidth: 640, marginLeft: 'auto', marginRight: 'auto' }}>
            <div className="eyebrow" style={{ marginBottom: 16 }}><span className="dot"></span>Segurança</div>
            <h2 className="h1" style={{ marginBottom: 16 }}>Seus dados, sob controle.</h2>
          </div>
        </Reveal>
        <Reveal variant="stagger" className="grid grid-cols-2 md:grid-cols-4 gap-5">
          {([
            { n: '99,9%', l: 'Uptime alvo', s: 'Cloud com failover regional' },
            { n: 'LGPD', l: 'Conformidade', s: 'Política e tratamento documentados' },
            { n: 'TLS 1.3', l: 'Criptografia', s: 'Em trânsito · senhas com bcrypt' },
            { n: 'Export', l: 'Seus dados', s: 'CSV ou JSON, a qualquer hora' },
          ] as const).map((s, i) => (
            <div key={i} className="card" style={{ padding: 24 }}>
              <div className="num" style={{ fontSize: 22, fontWeight: 700, color: 'var(--gunmetal)', marginBottom: 8 }}>{s.n}</div>
              <div style={{ fontSize: 14, fontWeight: 600, color: 'var(--gunmetal)', marginBottom: 4 }}>{s.l}</div>
              <div style={{ fontSize: 13, color: 'var(--body)' }}>{s.s}</div>
            </div>
          ))}
        </Reveal>
      </div>
    </section>
  )
}

export function FAQ() {
  const [open, setOpen] = useState(0)
  const items = [
    { q: 'Funciona no celular?', a: 'Funciona inteiro pelo celular. O mecânico abre OS, fotografa, dita por voz. O dono vê o dashboard. Computador é opcional.' },
    { q: 'Quanto tempo leva pra implantar?', a: 'Onboarding por vídeo de 8 minutos. No primeiro dia você abre OS de verdade. Em 30 dias o dashboard tem dado suficiente.' },
    { q: 'Vou perder os dados que tenho hoje?', a: 'Não. Importamos planilha, caderno digitalizado ou base de outro sistema. Cliente, veículo e histórico de OS entram na primeira semana.' },
    { q: 'Meus mecânicos não gostam de tecnologia. Vão usar?', a: 'A interface é desenhada para mecânico, não para TI. Foto, voz e três toques. A maioria abre a primeira OS sozinho ainda no primeiro dia.' },
    { q: 'E se eu cancelar? Levo os dados?', a: 'Sem contrato mínimo. Cancela quando quiser. Seus dados saem em CSV ou JSON, a qualquer hora.' },
    { q: 'Quem está por trás?', a: 'Time pequeno em Porto Alegre. Fundador veio de produto, CTO de fintech. Sem capital de risco apressando — receita primeiro.' },
  ]
  return (
    <section className="section" id="faq">
      <div className="container-tight">
        <Reveal>
          <div style={{ textAlign: 'center', marginBottom: 40 }}>
            <div className="eyebrow" style={{ marginBottom: 16 }}><span className="dot"></span>Perguntas frequentes</div>
            <h2 className="h1">Tudo que você precisa saber.</h2>
          </div>
        </Reveal>
        <Reveal delay={80}>
        <div className="card" style={{ overflow: 'hidden' }}>
          {items.map((it, i) => {
            const isOpen = open === i
            return (
              <div key={i} style={{ borderBottom: i < items.length - 1 ? '1px solid var(--line)' : 'none' }}>
                <button onClick={() => setOpen(isOpen ? -1 : i)} style={{ width: '100%', padding: '18px 24px', background: 'transparent', border: 0, display: 'flex', justifyContent: 'space-between', alignItems: 'center', textAlign: 'left', color: 'var(--gunmetal)', cursor: 'pointer' }}>
                  <span style={{ fontSize: 15, fontWeight: 600 }}>{it.q}</span>
                  <span style={{ fontSize: 18, color: 'var(--mute)', transition: 'transform .2s', transform: isOpen ? 'rotate(45deg)' : 'rotate(0deg)' }}>+</span>
                </button>
                {isOpen && (
                  <div style={{ padding: '0 24px 20px', fontSize: 14, lineHeight: 1.6, color: 'var(--body)' }}>{it.a}</div>
                )}
              </div>
            )
          })}
        </div>
        </Reveal>
      </div>
    </section>
  )
}
