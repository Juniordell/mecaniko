/**
 * Two infinite-scroll rows running opposite directions. Workshop names
 * are illustrative until consent is signed (CDC art. 37 + LGPD).
 */
const ROW_A = [
  'Mecânica do Cláudio',
  'Centro Auto Sarandi',
  'Auto-Elétrica POA',
  'Garagem 24',
  'Box 7 Tristeza',
  'Oficina Bento',
  'Cinco Eixos',
  'AutoCenter Petrópolis',
]

const ROW_B = [
  'Mec. Vânia',
  'Pneutrac Canoas',
  'BG Motors',
  'Auto-Mecânica Floresta',
  'Centro Automotivo Cidade Baixa',
  'Box do Adriano',
  'Mec. Menino Deus',
  'Auto-Elétrica Bento',
]

function Row({ items, reverse }: { items: string[]; reverse?: boolean }) {
  // Render twice so the loop is seamless.
  const all = [...items, ...items]
  return (
    <div className={'v2-marquee__row' + (reverse ? ' v2-marquee__row--reverse' : '')}>
      {all.map((t, i) => (
        <span key={i} className="v2-marquee__item">
          {t}
          {i < all.length - 1 && <span className="v2-marquee__item-dot" aria-hidden />}
        </span>
      ))}
    </div>
  )
}

export function Marquee() {
  return (
    <div aria-label="Oficinas em piloto" role="region">
      <div className="v2-marquee">
        <Row items={ROW_A} />
      </div>
      <div className="v2-marquee">
        <Row items={ROW_B} reverse />
      </div>
    </div>
  )
}
