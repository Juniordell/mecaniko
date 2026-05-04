/* Pricing + final CTA + Footer — calm. Manifesto/Comparison/RealNumbers/Stance removed. */

const Manifesto = () => null;
const Comparison = () => null;
const RealNumbers = () => null;
const Stance = () => null;

const Pricing = () => {
  const plans = [
    { name: 'Founder', tag: '30 primeiras oficinas', price: '197', features: ['OS digital ilimitada', 'Pix + NFS-e', '500 mensagens WhatsApp/mês', '3 usuários', 'Suporte por e-mail'], cta: 'Reservar vaga' },
    { name: 'Essencial', tag: 'Para 3 a 10 boxes', price: '497', features: ['Tudo do Founder', 'Cotação automática', '3.000 mensagens WhatsApp/mês', '10 usuários', 'IA generativa', 'Suporte por WhatsApp'], cta: 'Falar com vendas', highlight: true },
    { name: 'Profissional', tag: 'Redes de 2 a 5 lojas', price: '997', features: ['Tudo do Essencial', 'WhatsApp ilimitado', 'Multi-loja · BI', 'Usuários ilimitados', 'IA avançada', 'Suporte dedicado'], cta: 'Falar com vendas' },
  ];

  return (
    <section className="section" id="planos">
      <div className="container">
        <div style={{ textAlign: 'center', marginBottom: 48, maxWidth: 640, marginLeft: 'auto', marginRight: 'auto' }}>
          <div className="eyebrow" style={{ marginBottom: 16 }}><span className="dot"></span>Planos</div>
          <h2 className="h1" style={{ marginBottom: 16 }}>Preço claro. Sem surpresa.</h2>
          <p className="lede">Sem implantação, sem contrato mínimo. Primeira mensalidade só depois de 30 dias usando.</p>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 20 }}>
          {plans.map((p, i) => (
            <div key={i} className="card" style={{
              padding: 32,
              borderColor: p.highlight ? 'var(--gunmetal)' : 'var(--line)',
              borderWidth: p.highlight ? 2 : 1,
              position: 'relative',
            }}>
              {p.highlight && (
                <div style={{
                  position: 'absolute', top: -10, left: 24,
                  background: 'var(--gunmetal)', color: '#fff',
                  fontSize: 11, fontWeight: 600,
                  padding: '4px 10px', borderRadius: 4,
                }}>Mais popular</div>
              )}
              <div className="h2" style={{ marginBottom: 4 }}>{p.name}</div>
              <div style={{ fontSize: 13, color: 'var(--mute)', marginBottom: 24 }}>{p.tag}</div>
              <div style={{ display: 'flex', alignItems: 'baseline', gap: 4, marginBottom: 24 }}>
                <span style={{ fontSize: 14, color: 'var(--mute)' }}>R$</span>
                <span className="num" style={{ fontSize: 36, fontWeight: 700, color: 'var(--gunmetal)' }}>{p.price}</span>
                <span style={{ fontSize: 13, color: 'var(--mute)' }}>/mês</span>
              </div>
              <a href="#waitlist" className={p.highlight ? 'btn btn--primary' : 'btn btn--ghost'} style={{ width: '100%', justifyContent: 'center', marginBottom: 24 }}>
                {p.cta}
              </a>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {p.features.map((f, j) => (
                  <div key={j} style={{ display: 'grid', gridTemplateColumns: '16px 1fr', gap: 10, fontSize: 13, color: 'var(--body)' }}>
                    <svg width="14" height="14" viewBox="0 0 14 14" style={{ marginTop: 4 }}>
                      <path d="M2 7l3.5 3.5L12 4" stroke="#1C1F23" strokeWidth="1.6" fill="none" strokeLinecap="round" strokeLinejoin="round"/>
                    </svg>
                    <span>{f}</span>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

const Waitlist = () => {
  const [submitted, setSubmitted] = React.useState(false);
  const handle = (e) => { e.preventDefault(); setSubmitted(true); };

  return (
    <section className="section" id="waitlist" style={{ background: 'var(--gunmetal)', color: '#F4F3F0' }}>
      <div className="container-tight" style={{ textAlign: 'center' }}>
        <h2 style={{ fontSize: 'clamp(28px, 3vw, 40px)', fontWeight: 700, letterSpacing: '-0.018em', lineHeight: 1.15, margin: 0, marginBottom: 16, color: '#F4F3F0' }}>
          Pronto para começar?
        </h2>
        <p style={{ fontSize: 16, color: 'var(--dark-mute)', maxWidth: 520, margin: '0 auto 32px' }}>
          Agende uma demonstração de 20 minutos. Sem compromisso.
        </p>

        {!submitted ? (
          <form onSubmit={handle} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr auto', gap: 8, maxWidth: 560, margin: '0 auto' }}>
            <input required placeholder="Nome da oficina" style={{ height: 44, padding: '0 14px', background: 'transparent', border: '1px solid rgba(255,255,255,0.18)', color: '#F4F3F0', fontFamily: 'inherit', fontSize: 14, borderRadius: 6, outline: 'none' }}/>
            <input required type="tel" placeholder="WhatsApp" style={{ height: 44, padding: '0 14px', background: 'transparent', border: '1px solid rgba(255,255,255,0.18)', color: '#F4F3F0', fontFamily: 'inherit', fontSize: 14, borderRadius: 6, outline: 'none' }}/>
            <button type="submit" className="btn btn--accent" style={{ height: 44 }}>Agendar →</button>
          </form>
        ) : (
          <div style={{ padding: 20, border: '1px solid rgba(255,255,255,0.18)', borderRadius: 6, maxWidth: 560, margin: '0 auto' }}>
            <div style={{ fontSize: 14, fontWeight: 600, color: '#F4F3F0', marginBottom: 4 }}>✓ Pedido recebido.</div>
            <div style={{ fontSize: 13, color: 'var(--dark-mute)' }}>Vamos chamar no WhatsApp em até 48h.</div>
          </div>
        )}
      </div>
    </section>
  );
};

const Footer = () => (
  <footer style={{ background: 'var(--bg)', borderTop: '1px solid var(--line)', padding: '48px 0 32px' }}>
    <div className="container">
      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr 1fr', gap: 40, marginBottom: 40 }}>
        <div>
          <MecanikoLockup iconSize={28} wordSize={18} color="#1C1F23"/>
          <p style={{ fontSize: 13, color: 'var(--mute)', maxWidth: 320, marginTop: 16, lineHeight: 1.55 }}>
            Sistema de gestão para oficinas mecânicas brasileiras.
          </p>
        </div>
        {[
          { t: 'Produto', items: [['Dashboard', '#produto'], ['Recursos', '#features'], ['Integrações', '#integracoes'], ['Planos', '#planos']] },
          { t: 'Empresa', items: [['Sobre', '#'], ['Blog', '#'], ['Contato', '#'], ['Carreira', '#']] },
          { t: 'Legal', items: [['Termos', '#'], ['Privacidade', '#'], ['LGPD', '#'], ['Status', '#']] },
        ].map((col, i) => (
          <div key={i}>
            <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--gunmetal)', marginBottom: 14 }}>{col.t}</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, fontSize: 13, color: 'var(--mute)' }}>
              {col.items.map(([l, h], j) => <a key={j} href={h}>{l}</a>)}
            </div>
          </div>
        ))}
      </div>
      <div style={{ paddingTop: 20, borderTop: '1px solid var(--line)', display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12, fontSize: 12, color: 'var(--faint)' }}>
        <span>© 2026 Mecaniko · CNPJ 00.000.000/0001-00</span>
        <span>Porto Alegre · RS</span>
      </div>
    </div>
  </footer>
);

window.Pricing = Pricing;
window.Manifesto = Manifesto;
window.Comparison = Comparison;
window.RealNumbers = RealNumbers;
window.Stance = Stance;
window.Waitlist = Waitlist;
window.Footer = Footer;
