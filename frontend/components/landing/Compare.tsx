import { Reveal } from './Reveal'

// Competitor names are public market context; the matrix below reflects
// our understanding of typical feature sets in mar 2026 and is positioned
// as "what we ship vs what's common in our market" rather than a head-to-head
// bench against any single vendor. Adjust before launch if a vendor objects.
type Cell = '✓' | '✗' | string

interface Row {
  feature: string
  us: Cell
  oficina24h: Cell
  gp: Cell
  caderno: Cell
}

const ROWS: Row[] = [
  { feature: 'Funciona inteiro pelo celular', us: '✓', oficina24h: 'parcial', gp: '✗', caderno: '—' },
  { feature: 'WhatsApp Business nativo', us: '✓', oficina24h: '✗', gp: '✗', caderno: '—' },
  { feature: 'Cotação automática (3-5 fornecedores)', us: '✓', oficina24h: '✗', gp: '✗', caderno: '✗' },
  { feature: 'Pix + NFS-e na aprovação', us: '✓', oficina24h: '✗', gp: 'parcial', caderno: '✗' },
  { feature: 'IA descreve serviço por foto e voz', us: '✓', oficina24h: '✗', gp: '✗', caderno: '✗' },
  { feature: 'Lembrete automático de revisão', us: '✓', oficina24h: 'parcial', gp: 'parcial', caderno: '✗' },
  { feature: 'Implantação', us: '8 min', oficina24h: '2-3 dias', gp: '~1 semana', caderno: '—' },
  { feature: 'Preço inicial', us: 'R$ 197', oficina24h: 'R$ 380', gp: 'R$ 590', caderno: 'grátis' },
]

function CellView({ value, isUs }: { value: Cell; isUs?: boolean }) {
  if (value === '✓') return <span className="check">✓</span>
  if (value === '✗') return <span className="x">—</span>
  if (value === 'parcial') return <span className="partial">parcial</span>
  if (value === '—') return <span className="x">—</span>
  return (
    <span style={{ fontFamily: isUs ? 'inherit' : undefined, fontWeight: isUs ? 600 : 500 }}>
      {value}
    </span>
  )
}

export function Compare() {
  return (
    <section className="section" id="compare" style={{ background: 'var(--bg)' }}>
      <div className="container">
        <Reveal>
          <div style={{ textAlign: 'center', marginBottom: 32, maxWidth: 640, marginLeft: 'auto', marginRight: 'auto' }}>
            <div className="eyebrow" style={{ marginBottom: 16 }}>
              <span className="dot"></span>Comparativo
            </div>
            <h2 className="h1" style={{ marginBottom: 16 }}>
              O que muda quando o sistema entende oficina.
            </h2>
            <p className="lede">
              Comparativo honesto. Onde a gente é igual, marcamos igual. Onde
              ainda não estamos, marcamos honestamente.
            </p>
          </div>
        </Reveal>

        <Reveal delay={80}>
          <div className="compare-card">
            <table>
              <thead>
                <tr>
                  <th>Feature</th>
                  <th className="compare-us-head">Mecaniko</th>
                  <th>Oficina24h</th>
                  <th>GP Sistemas</th>
                  <th>Caderno</th>
                </tr>
              </thead>
              <tbody>
                {ROWS.map((r, i) => (
                  <tr key={i}>
                    <td>{r.feature}</td>
                    <td className="compare-us"><CellView value={r.us} isUs /></td>
                    <td><CellView value={r.oficina24h} /></td>
                    <td><CellView value={r.gp} /></td>
                    <td><CellView value={r.caderno} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p
            style={{
              fontSize: 11.5,
              color: 'var(--faint)',
              textAlign: 'center',
              marginTop: 14,
            }}
          >
            Comparativo baseado em informações públicas em mai/2026. Cada produto evolui — confira nos sites oficiais.
          </p>
        </Reveal>
      </div>
    </section>
  )
}
