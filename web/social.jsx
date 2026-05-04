/* Integrations + Testimonials + Customers — calm */

const Integrations = () => {
  const items = [
    { n: 'Pix', g: 'Pagamento' },
    { n: 'Stone', g: 'Pagamento' },
    { n: 'PagBank', g: 'Pagamento' },
    { n: 'Mercado Pago', g: 'Pagamento' },
    { n: 'NFS-e', g: 'Fiscal' },
    { n: 'Sieg', g: 'Fiscal' },
    { n: 'Focus NFe', g: 'Fiscal' },
    { n: 'Domínio', g: 'Fiscal' },
    { n: 'Mecanizou', g: 'Peça' },
    { n: 'Cinoa', g: 'Peça' },
    { n: 'OBD-Link', g: 'Diagnóstico' },
    { n: 'Sindipeças', g: 'Peça' },
    { n: 'WhatsApp API', g: 'Comunicação' },
    { n: 'Twilio', g: 'Comunicação' },
    { n: 'Google Calendar', g: 'Comunicação' },
    { n: 'Webhooks', g: 'Comunicação' },
  ];

  return (
    <section className="section" id="integracoes" style={{ background: 'var(--surface-2)' }}>
      <div className="container">
        <div style={{ textAlign: 'center', marginBottom: 48, maxWidth: 640, marginLeft: 'auto', marginRight: 'auto' }}>
          <div className="eyebrow" style={{ marginBottom: 16 }}><span className="dot"></span>Integrações</div>
          <h2 className="h1" style={{ marginBottom: 16 }}>Conecta no que você já usa.</h2>
          <p className="lede">
            16 integrações nativas em adquirente, fiscal, peça e comunicação.
            Webhook aberto para o que faltar.
          </p>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 12 }}>
          {items.map((it, i) => (
            <div key={i} className="card" style={{ padding: '18px 16px', background: 'var(--surface)' }}>
              <div style={{ fontSize: 11, color: 'var(--mute)', marginBottom: 4 }}>{it.g}</div>
              <div style={{ fontSize: 14, fontWeight: 600, color: 'var(--gunmetal)' }}>{it.n}</div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

const Customers = () => null; // moved into hero strip

const Testimonials = () => {
  const items = [
    { metric: '+R$ 11k', metricL: 'Em 30 dias', q: 'Eu trabalhava 12 horas por dia e ainda ficava 2 horas no telefone. Hoje, esse tempo virou OS aprovada.', who: 'Cláudio', role: '6 boxes · Sarandi' },
    { metric: '38%', metricL: 'Taxa de retorno', q: 'Nunca soube quanto cliente voltava em 90 dias. Quando vi o número, entendi onde estava perdendo dinheiro há 12 anos.', who: 'Adriano', role: '4 boxes · Bento Gonçalves' },
    { metric: '3 min', metricL: 'P/ aprovar OS', q: 'O cliente aprova o orçamento no WhatsApp em 3 minutos. Antes eram 2 dias e meia ligação perdida.', who: 'Vânia', role: '8 boxes · Canoas' },
  ];
  return (
    <section className="section">
      <div className="container">
        <div style={{ textAlign: 'center', marginBottom: 48, maxWidth: 640, marginLeft: 'auto', marginRight: 'auto' }}>
          <div className="eyebrow" style={{ marginBottom: 16 }}><span className="dot"></span>Quem usa</div>
          <h2 className="h1">Donos falam por nós.</h2>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 20 }}>
          {items.map((it, i) => (
            <div key={i} className="card" style={{ padding: 28 }}>
              <div style={{ marginBottom: 20, paddingBottom: 20, borderBottom: '1px solid var(--line-soft)' }}>
                <div className="num" style={{ fontSize: 28, fontWeight: 700, color: 'var(--gunmetal)', letterSpacing: '-0.02em', lineHeight: 1 }}>{it.metric}</div>
                <div style={{ fontSize: 12, color: 'var(--mute)', marginTop: 6 }}>{it.metricL}</div>
              </div>
              <p style={{ fontSize: 15, lineHeight: 1.55, color: 'var(--ink)', margin: 0, marginBottom: 24, textWrap: 'pretty' }}>
                "{it.q}"
              </p>
              <div style={{ display: 'grid', gridTemplateColumns: '36px 1fr', gap: 12, alignItems: 'center' }}>
                <div className="photo-placeholder" style={{ aspectRatio: '1/1', fontSize: 8, padding: 4 }}>FOTO</div>
                <div>
                  <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--gunmetal)' }}>{it.who}</div>
                  <div style={{ fontSize: 12, color: 'var(--mute)' }}>{it.role}</div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

window.Integrations = Integrations;
window.Customers = Customers;
window.Testimonials = Testimonials;
