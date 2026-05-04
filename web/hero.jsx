/* Nav + Hero — calm, professional */

const Nav = () => (
  <nav className="nav">
    <div className="container nav-inner">
      <a href="#top" className="nav-logo">
        <MecanikoLockup iconSize={28} wordSize={18} color="#1C1F23" />
      </a>
      <div className="nav-links">
        <a href="#produto">Produto</a>
        <a href="#features">Features</a>
        <a href="#integracoes">Integrações</a>
        <a href="#planos">Planos</a>
        <a href="#faq">FAQ</a>
      </div>
      <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
        <a href="#login" className="btn btn--ghost" style={{ height: 36, fontSize: 13 }}>Entrar</a>
        <a href="#waitlist" className="btn btn--primary" style={{ height: 36, fontSize: 13 }}>
          Demonstração
        </a>
      </div>
    </div>
  </nav>
);

/* HERO ----------------------------------------------- */
const Hero = ({ variant = 'pergunta' }) => {
  return (
    <section className="section" id="top" style={{ paddingTop: 80, paddingBottom: 80 }}>
      <div className="container">
        {variant === 'pergunta' && <HeroPergunta />}
        {variant === 'promessa' && <HeroPromessa />}
        {variant === 'numero' && <HeroNumero />}
      </div>
    </section>
  );
};

const HeroPergunta = () => (
  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 64, alignItems: 'center' }}>
    <div>
      <div className="eyebrow" style={{ marginBottom: 20 }}>
        <span className="dot"></span>Software para oficinas mecânicas
      </div>
      <h1 className="display" style={{ marginBottom: 20 }}>
        O sistema que sua oficina precisa para crescer.
      </h1>
      <p className="lede" style={{ marginBottom: 32, maxWidth: 480 }}>
        OS digital, comunicação no WhatsApp, cotação automática e dashboard
        que mostra o que importa. Tudo em um só lugar.
      </p>
      <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', marginBottom: 24 }}>
        <a href="#waitlist" className="btn btn--primary">
          Agendar demonstração
          <span className="arrow">→</span>
        </a>
        <a href="#produto" className="btn btn--ghost">Ver o produto</a>
      </div>
      <div style={{ display: 'flex', gap: 24, fontSize: 13, color: 'var(--mute)', flexWrap: 'wrap' }}>
        <span>✓ 30 dias grátis</span>
        <span>✓ Sem contrato mínimo</span>
        <span>✓ Onboarding em 8 minutos</span>
      </div>
    </div>
    <HeroProductPreview />
  </div>
);

const HeroPromessa = () => (
  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 64, alignItems: 'center' }}>
    <div>
      <div className="eyebrow" style={{ marginBottom: 20 }}>
        <span className="dot"></span>Plataforma de gestão para oficinas
      </div>
      <h1 className="display" style={{ marginBottom: 20 }}>
        Gerencie sua oficina com clareza.
      </h1>
      <p className="lede" style={{ marginBottom: 32, maxWidth: 480 }}>
        Da entrada do veículo à nota fiscal. Mecaniko organiza o fluxo
        para você focar no que sabe fazer melhor.
      </p>
      <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', marginBottom: 24 }}>
        <a href="#waitlist" className="btn btn--primary">Agendar demonstração<span className="arrow">→</span></a>
        <a href="#produto" className="btn btn--ghost">Ver o produto</a>
      </div>
      <div style={{ display: 'flex', gap: 24, fontSize: 13, color: 'var(--mute)', flexWrap: 'wrap' }}>
        <span>✓ 30 dias grátis</span>
        <span>✓ Sem contrato mínimo</span>
      </div>
    </div>
    <HeroProductPreview />
  </div>
);

const HeroNumero = () => (
  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 64, alignItems: 'center' }}>
    <div>
      <div className="eyebrow" style={{ marginBottom: 20 }}>
        <span className="dot"></span>Resultado em 30 dias
      </div>
      <h1 className="display" style={{ marginBottom: 20 }}>
        Mais margem. Menos tempo no telefone.
      </h1>
      <p className="lede" style={{ marginBottom: 32, maxWidth: 480 }}>
        Oficinas usando Mecaniko recuperam em média R$ 11.000 por mês —
        sem cortar funcionário, sem mexer no preço.
      </p>
      <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', marginBottom: 24 }}>
        <a href="#waitlist" className="btn btn--primary">Agendar demonstração<span className="arrow">→</span></a>
        <a href="#produto" className="btn btn--ghost">Ver o produto</a>
      </div>
    </div>
    <HeroProductPreview />
  </div>
);

/* Compact product preview for hero */
const HeroProductPreview = () => (
  <div className="card" style={{ padding: 0, overflow: 'hidden', boxShadow: '0 12px 40px -12px rgba(28,31,35,0.18)' }}>
    <div style={{
      display: 'flex', alignItems: 'center', gap: 8,
      padding: '10px 14px',
      borderBottom: '1px solid var(--line-soft)',
      background: 'var(--surface-2)',
    }}>
      <span style={{ width: 10, height: 10, borderRadius: '50%', background: '#E94B57' }}></span>
      <span style={{ width: 10, height: 10, borderRadius: '50%', background: '#F2C94C' }}></span>
      <span style={{ width: 10, height: 10, borderRadius: '50%', background: '#22C55E' }}></span>
      <span style={{ marginLeft: 12, fontSize: 12, color: 'var(--faint)' }}>app.mecaniko.com.br</span>
    </div>
    <div style={{ padding: 20 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 4 }}>
        <div style={{ fontSize: 12, color: 'var(--mute)' }}>Faturamento · abril</div>
        <div style={{ fontSize: 11, color: '#22C55E' }}>↗ 12%</div>
      </div>
      <div className="num" style={{ fontSize: 28, fontWeight: 700, color: 'var(--gunmetal)', marginBottom: 18 }}>
        R$ 187.420
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 18 }}>
        {[
          { l: 'Ticket médio', v: 'R$ 642' },
          { l: 'Retorno 90 dias', v: '38%' },
          { l: 'Tempo parado', v: '1d 14h' },
          { l: 'OS este mês', v: '87' },
        ].map((s, i) => (
          <div key={i} style={{ padding: '10px 12px', background: 'var(--surface-2)', borderRadius: 6 }}>
            <div style={{ fontSize: 11, color: 'var(--mute)', marginBottom: 4 }}>{s.l}</div>
            <div className="num" style={{ fontSize: 16, fontWeight: 600, color: 'var(--gunmetal)' }}>{s.v}</div>
          </div>
        ))}
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
        {[
          { who: 'Honda Civic · IUR-3402', s: 'Em diagnóstico', c: '#F2C94C' },
          { who: 'VW Gol · LMP-7821', s: 'Aprovação cliente', c: '#22C55E' },
          { who: 'Fiat Strada · KSA-9920', s: 'Aguardando peça', c: 'var(--faint)' },
        ].map((it, i) => (
          <div key={i} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 12px', border: '1px solid var(--line-soft)', borderRadius: 6, fontSize: 12 }}>
            <span style={{ color: 'var(--gunmetal)' }}>{it.who}</span>
            <span style={{ display: 'flex', alignItems: 'center', gap: 6, color: 'var(--mute)' }}>
              <span style={{ width: 6, height: 6, borderRadius: '50%', background: it.c }}></span>
              {it.s}
            </span>
          </div>
        ))}
      </div>
    </div>
  </div>
);

/* PRESSURE → CUSTOMER LOGOS / TRUST STRIP ----------- */
const Pressure = () => (
  <section style={{ padding: '40px 0', borderTop: '1px solid var(--line)', borderBottom: '1px solid var(--line)' }}>
    <div className="container">
      <div style={{ textAlign: 'center', marginBottom: 24, fontSize: 13, color: 'var(--mute)' }}>
        Mais de <strong style={{ color: 'var(--gunmetal)' }}>23 oficinas</strong> em Porto Alegre já confiam no Mecaniko
      </div>
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(6, 1fr)',
        gap: 32,
        alignItems: 'center',
      }}>
        {[
          'Oficina Bento',
          'Centro Auto Sarandi',
          'Mec. do Cláudio',
          'Auto-Elétrica POA',
          'Garagem 24',
          'Box 7 Tristeza',
        ].map((s, i) => (
          <div key={i} style={{
            fontSize: 13,
            color: 'var(--faint)',
            textAlign: 'center',
            fontWeight: 500,
            letterSpacing: '0.02em',
          }}>
            {s}
          </div>
        ))}
      </div>
    </div>
  </section>
);

window.Nav = Nav;
window.Hero = Hero;
window.Pressure = Pressure;
