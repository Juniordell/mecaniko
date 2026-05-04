/* Product proof: dashboard mockup, OS flow, WhatsApp message */

const DashboardMock = () => (
  <div className="card" style={{ padding: 0, overflow: 'hidden', boxShadow: '0 8px 32px -12px rgba(28,31,35,0.12)' }}>
    <div style={{
      display: 'flex', alignItems: 'center', justifyContent: 'space-between',
      padding: '14px 18px',
      borderBottom: '1px solid var(--line-soft)',
      background: 'var(--surface-2)',
    }}>
      <MecanikoLockup iconSize={22} wordSize={14} color="#1C1F23" />
      <div style={{ fontSize: 12, color: 'var(--mute)' }}>Oficina Bento Gonçalves · Abril</div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 11, color: 'var(--mute)' }}>
        <span className="live-dot"></span> sincronizado
      </div>
    </div>

    <div style={{ padding: '24px 24px 20px' }}>
      <div style={{ fontSize: 12, color: 'var(--mute)', marginBottom: 6 }}>Faturamento · este mês</div>
      <div style={{ display: 'flex', alignItems: 'baseline', gap: 12 }}>
        <div className="num" style={{ fontSize: 36, fontWeight: 700, color: 'var(--gunmetal)', letterSpacing: '-0.02em' }}>
          R$ 187.420
        </div>
        <div style={{ fontSize: 12, color: '#22C55E', padding: '2px 8px', background: 'rgba(34,197,94,0.1)', borderRadius: 4 }}>
          ↗ 12% vs março
        </div>
      </div>
    </div>

    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', borderTop: '1px solid var(--line-soft)' }}>
      {[
        { l: 'Ticket médio', v: 'R$ 642', s: '87 OS' },
        { l: 'Retorno 90d', v: '38%', s: '↗ +4 pontos' },
        { l: 'Tempo parado', v: '1d 14h', s: 'meta: 1d' },
        { l: 'Top mecânico', v: 'Adriano', s: 'R$ 42k' },
      ].map((x, i) => (
        <div key={i} style={{
          padding: '16px 18px',
          borderRight: i < 3 ? '1px solid var(--line-soft)' : 'none',
        }}>
          <div style={{ fontSize: 11, color: 'var(--mute)', marginBottom: 6 }}>{x.l}</div>
          <div className="num" style={{ fontSize: 18, fontWeight: 600, color: 'var(--gunmetal)', marginBottom: 2 }}>{x.v}</div>
          <div style={{ fontSize: 11, color: 'var(--faint)' }}>{x.s}</div>
        </div>
      ))}
    </div>
  </div>
);

const DashboardSection = () => (
  <section className="section" id="produto">
    <div className="container">
      <div style={{ textAlign: 'center', marginBottom: 56, maxWidth: 640, marginLeft: 'auto', marginRight: 'auto' }}>
        <div className="eyebrow" style={{ marginBottom: 16 }}><span className="dot"></span>Dashboard</div>
        <h2 className="h1" style={{ marginBottom: 16 }}>
          O pulso da oficina em uma tela.
        </h2>
        <p className="lede">
          Cinco números que respondem o que o dono nunca conseguiu medir.
          Sem relatório, sem planilha — só clareza.
        </p>
      </div>
      <DashboardMock />
    </div>
  </section>
);

/* OS FLOW + WHATSAPP --------------------------------- */
const OSFlow = () => (
  <section className="section" id="fluxo" style={{ background: 'var(--surface-2)' }}>
    <div className="container">
      <div style={{ textAlign: 'center', marginBottom: 56, maxWidth: 640, marginLeft: 'auto', marginRight: 'auto' }}>
        <div className="eyebrow" style={{ marginBottom: 16 }}><span className="dot"></span>Fluxo de OS</div>
        <h2 className="h1" style={{ marginBottom: 16 }}>
          Da entrada do veículo ao WhatsApp do cliente.
        </h2>
        <p className="lede">
          O mecânico fotografa e dita por voz. O cliente aprova item por item
          em três toques. Sem PDF, sem e-mail, sem ligação perdida.
        </p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 24 }}>
        {/* OS card */}
        <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
          <div style={{
            display: 'flex', alignItems: 'center', justifyContent: 'space-between',
            padding: '14px 18px',
            borderBottom: '1px solid var(--line-soft)',
            background: 'var(--bg)',
          }}>
            <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--gunmetal)' }}>OS #4827</div>
            <div style={{ fontSize: 12, color: 'var(--mute)' }}>04 abr · 09:42</div>
          </div>
          <div style={{ padding: 20 }}>
            <div style={{ fontSize: 11, color: 'var(--mute)', marginBottom: 4 }}>Veículo</div>
            <div style={{ fontSize: 15, fontWeight: 600, color: 'var(--gunmetal)', marginBottom: 2 }}>Honda Civic LXL · 2014</div>
            <div className="num" style={{ fontSize: 12, color: 'var(--mute)', marginBottom: 18 }}>IUR-3402 · 142.380 km</div>

            <div style={{ fontSize: 11, color: 'var(--mute)', marginBottom: 10 }}>Itens diagnosticados</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {[
                { name: 'Correia de distribuição', t: 'Urgente', price: 'R$ 380', accent: true },
                { name: 'Rolamento tensor', t: 'Urgente', price: 'R$ 140' },
                { name: 'Bomba d\'água', t: 'Recomendado', price: 'R$ 220' },
                { name: 'Mão de obra · 4h', t: '', price: 'R$ 480' },
              ].map((it, i) => (
                <div key={i} style={{
                  display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                  padding: '10px 12px',
                  border: '1px solid ' + (it.accent ? 'rgba(229,185,53,0.4)' : 'var(--line-soft)'),
                  background: it.accent ? 'rgba(242,201,76,0.08)' : 'transparent',
                  borderRadius: 6,
                }}>
                  <div>
                    <div style={{ fontSize: 13, fontWeight: 500, color: 'var(--gunmetal)' }}>{it.name}</div>
                    {it.t && <div style={{ fontSize: 10, marginTop: 2, color: it.t === 'Urgente' ? 'var(--yellow-deep)' : 'var(--mute)' }}>{it.t}</div>}
                  </div>
                  <div className="num" style={{ fontSize: 13, fontWeight: 600, color: 'var(--gunmetal)' }}>{it.price}</div>
                </div>
              ))}
            </div>
            <div style={{
              marginTop: 16, paddingTop: 14,
              borderTop: '1px solid var(--line-soft)',
              display: 'flex', justifyContent: 'space-between', alignItems: 'center',
            }}>
              <div style={{ fontSize: 12, color: 'var(--mute)' }}>Total estimado</div>
              <div className="num" style={{ fontSize: 18, fontWeight: 700, color: 'var(--gunmetal)' }}>R$ 1.220</div>
            </div>
          </div>
        </div>

        {/* WhatsApp message */}
        <div style={{ background: '#0b141a', border: '1px solid var(--line)', padding: 20, borderRadius: 8 }}>
          <div style={{
            display: 'flex', alignItems: 'center', gap: 10,
            paddingBottom: 12,
            borderBottom: '1px solid rgba(255,255,255,0.06)',
            marginBottom: 16,
          }}>
            <div style={{ width: 32, height: 32, background: 'var(--gunmetal)', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <MecanikoIcon size={18} color="#fff" accent="#F2C94C" />
            </div>
            <div>
              <div style={{ fontSize: 13, fontWeight: 500, color: '#e9edef' }}>Oficina Bento Gonçalves</div>
              <div style={{ fontSize: 11, color: '#8696a0' }}>via Mecaniko · WhatsApp</div>
            </div>
          </div>

          <div style={{
            background: '#202c33',
            padding: '12px 14px',
            color: '#e9edef',
            fontSize: 13,
            lineHeight: 1.5,
            maxWidth: '92%',
            borderRadius: '0 8px 8px 8px',
          }}>
            <div style={{ fontWeight: 600, marginBottom: 6 }}>Bom dia, Sr. Adriano.</div>
            <div style={{ marginBottom: 10 }}>
              Diagnóstico do Civic 2014. Correia de distribuição precisa
              ser substituída antes de quebrar.
            </div>
            <div style={{ marginBottom: 10 }}>
              Total estimado: <strong>R$ 1.220</strong> · 4h de serviço
            </div>
            <a href="#" style={{
              display: 'block',
              background: '#005c4b',
              padding: '9px 12px',
              color: '#e9edef',
              textDecoration: 'none',
              fontSize: 13,
              fontWeight: 500,
              textAlign: 'center',
              borderRadius: 4,
            }}>Ver e aprovar orçamento →</a>
            <div style={{ fontSize: 10, color: '#8696a0', textAlign: 'right', marginTop: 6 }}>09:43 ✓✓</div>
          </div>

          <div style={{ display: 'flex', gap: 6, marginTop: 16, flexWrap: 'wrap' }}>
            {['Aprovado em 3 toques', 'Pix gerado · NF emitida', 'Lembrete em 90 dias'].map((t, i) => (
              <div key={i} style={{
                fontSize: 11,
                color: '#8696a0',
                border: '1px solid rgba(255,255,255,0.1)',
                padding: '5px 10px',
                borderRadius: 4,
                flex: 1,
                textAlign: 'center',
              }}>{t}</div>
            ))}
          </div>
        </div>
      </div>
    </div>
  </section>
);

window.DashboardSection = DashboardSection;
window.OSFlow = OSFlow;
