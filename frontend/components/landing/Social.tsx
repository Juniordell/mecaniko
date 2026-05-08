import { Reveal } from './Reveal'

type IntegStatus = 'live' | 'soon'
interface IntegItem { n: string; g: string; s: IntegStatus }

export function Integrations() {
  const items: IntegItem[] = [
    { n: 'Pix', g: 'Pagamento', s: 'live' },
    { n: 'WhatsApp Business', g: 'Comunicação', s: 'live' },
    { n: 'Twilio', g: 'Comunicação', s: 'live' },
    { n: 'Focus NFe', g: 'Fiscal', s: 'soon' },
    { n: 'NFS-e Nacional', g: 'Fiscal', s: 'soon' },
    { n: 'Stone', g: 'Pagamento', s: 'soon' },
    { n: 'Mercado Pago', g: 'Pagamento', s: 'soon' },
    { n: 'PagBank', g: 'Pagamento', s: 'soon' },
    { n: 'Mecanizou', g: 'Peça', s: 'soon' },
    { n: 'Cinoa', g: 'Peça', s: 'soon' },
    { n: 'OBD-Link', g: 'Diagnóstico', s: 'soon' },
    { n: 'Google Calendar', g: 'Comunicação', s: 'soon' },
    { n: 'Webhooks', g: 'Extensão', s: 'soon' },
    { n: 'Sieg', g: 'Fiscal', s: 'soon' },
    { n: 'Domínio Sistemas', g: 'Fiscal', s: 'soon' },
    { n: 'Sindipeças', g: 'Peça', s: 'soon' },
  ]
  const liveCount = items.filter((x) => x.s === 'live').length
  return (
    <section className="section" id="integracoes" style={{ background: 'var(--surface-2)' }}>
      <div className="container">
        <Reveal style={{ textAlign: 'center', marginBottom: 48, maxWidth: 640, marginLeft: 'auto', marginRight: 'auto' }}>
          <div className="eyebrow" style={{ marginBottom: 16 }}><span className="dot"></span>Integrações</div>
          <h2 className="h1" style={{ marginBottom: 16 }}>Conecta no que você já usa.</h2>
          <p className="lede">
            {liveCount} integrações já no ar — Pix, WhatsApp Business, Twilio.
            Adquirentes e fiscal estão na fila. Webhook aberto para o que faltar.
          </p>
        </Reveal>
        <Reveal variant="stagger" className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {items.map((it, i) => (
            <div
              key={i}
              className="card"
              style={{
                padding: '18px 16px',
                background: 'var(--surface)',
                opacity: it.s === 'soon' ? 0.85 : 1,
                position: 'relative',
              }}
            >
              <div style={{ fontSize: 11, color: 'var(--mute)', marginBottom: 4 }}>{it.g}</div>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                <span style={{ fontSize: 14, fontWeight: 600, color: 'var(--gunmetal)' }}>{it.n}</span>
                {it.s === 'soon' ? (
                  <span style={{
                    fontSize: 9.5, fontWeight: 600, padding: '2px 6px',
                    background: 'var(--surface-2)', color: 'var(--mute)',
                    border: '1px solid var(--line)', borderRadius: 999,
                    textTransform: 'uppercase', letterSpacing: '0.04em',
                  }}>em breve</span>
                ) : (
                  <span style={{
                    fontSize: 9.5, fontWeight: 600, padding: '2px 6px',
                    background: 'rgba(34,197,94,0.12)', color: '#14532D',
                    border: '1px solid rgba(34,197,94,0.25)', borderRadius: 999,
                    textTransform: 'uppercase', letterSpacing: '0.04em',
                  }}>ativo</span>
                )}
              </div>
            </div>
          ))}
        </Reveal>
      </div>
    </section>
  )
}

// Testimonial copy is currently anonymized (initial + city only) until
// each customer signs explicit consent for full name + metric publication
// (LGPD + CDC art. 37). Update `who` to full name once verified.
interface Testimonial { metric: string; metricL: string; q: string; initials: string; who: string; role: string }

export function Testimonials() {
  const items: Testimonial[] = [
    {
      metric: '+R$ 11k',
      metricL: 'Faturamento mensal',
      q: 'Eu trabalhava 12 horas por dia e ainda ficava 2 horas no telefone. Hoje, esse tempo virou OS aprovada.',
      initials: 'CB',
      who: 'Cláudio B.',
      role: '6 boxes · Porto Alegre',
    },
    {
      metric: '38%',
      metricL: 'Taxa de retorno em 90 dias',
      q: 'Nunca soube quanto cliente voltava em 90 dias. Quando vi o número, entendi onde estava perdendo dinheiro.',
      initials: 'AS',
      who: 'Adriano S.',
      role: '4 boxes · Região metropolitana',
    },
    {
      metric: '3 min',
      metricL: 'Para aprovar uma OS',
      q: 'O cliente aprova o orçamento no WhatsApp em três minutos. Antes eram dois dias e meia ligação perdida.',
      initials: 'VL',
      who: 'Vânia L.',
      role: '8 boxes · Canoas',
    },
  ]
  return (
    <section className="section">
      <div className="container">
        <Reveal style={{ textAlign: 'center', marginBottom: 48, maxWidth: 640, marginLeft: 'auto', marginRight: 'auto' }}>
          <div className="eyebrow" style={{ marginBottom: 16 }}><span className="dot"></span>Quem usa</div>
          <h2 className="h1">Donos falam por nós.</h2>
        </Reveal>
        <Reveal variant="stagger" className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {items.map((it, i) => (
            <div key={i} className="card" style={{ padding: 28 }}>
              <div style={{ marginBottom: 20, paddingBottom: 20, borderBottom: '1px solid var(--line-soft)' }}>
                <div className="num" style={{ fontSize: 28, fontWeight: 700, color: 'var(--gunmetal)', letterSpacing: '-0.02em', lineHeight: 1 }}>{it.metric}</div>
                <div style={{ fontSize: 12, color: 'var(--mute)', marginTop: 6 }}>{it.metricL}</div>
              </div>
              <p style={{ fontSize: 15, lineHeight: 1.55, color: 'var(--ink)', margin: 0, marginBottom: 24 }}>
                &ldquo;{it.q}&rdquo;
              </p>
              <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
                <div
                  aria-hidden
                  style={{
                    width: 36, height: 36, borderRadius: '50%',
                    background: 'linear-gradient(135deg, var(--gunmetal), #3B3F45)',
                    color: '#fff', fontSize: 13, fontWeight: 600,
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    letterSpacing: '-0.01em', flexShrink: 0,
                  }}
                >
                  {it.initials}
                </div>
                <div>
                  <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--gunmetal)' }}>{it.who}</div>
                  <div style={{ fontSize: 12, color: 'var(--mute)' }}>{it.role}</div>
                </div>
              </div>
            </div>
          ))}
        </Reveal>
      </div>
    </section>
  )
}
