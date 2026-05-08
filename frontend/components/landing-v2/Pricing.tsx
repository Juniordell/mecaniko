'use client'

import { RevealV2 } from './Reveal'

interface Plan {
  name: string
  tag: string
  price: string
  features: string[]
  cta: string
  highlight?: boolean
}

const PLANS: Plan[] = [
  {
    name: 'Founder',
    tag: '30 primeiras oficinas',
    price: '197',
    features: ['OS digital ilimitada', 'Pix + NFS-e', '500 mensagens WhatsApp/mês', '3 usuários', 'Suporte por e-mail'],
    cta: 'Reservar vaga',
  },
  {
    name: 'Essencial',
    tag: 'Para 3 a 10 boxes',
    price: '497',
    features: ['Tudo do Founder', 'Cotação automática', '3.000 mensagens WhatsApp/mês', '10 usuários', 'IA generativa', 'Suporte por WhatsApp'],
    cta: 'Falar com vendas',
    highlight: true,
  },
  {
    name: 'Profissional',
    tag: 'Redes de 2 a 5 lojas',
    price: '997',
    features: ['Tudo do Essencial', 'WhatsApp ilimitado', 'Multi-loja · BI', 'Usuários ilimitados', 'IA avançada', 'Suporte dedicado'],
    cta: 'Falar com vendas',
  },
]

export function Pricing() {
  return (
    <section className="v2-section" id="planos">
      <div className="v2-container">
        <RevealV2 style={{ textAlign: 'center', marginBottom: 56, maxWidth: 720, marginLeft: 'auto', marginRight: 'auto' }}>
          <span className="v2-eyebrow">
            <span className="v2-eyebrow__pulse" aria-hidden />
            Planos
          </span>
          <h2 className="v2-h1" style={{ marginTop: 8 }}>
            Preço claro. Sem surpresa.
          </h2>
          <p className="v2-lede" style={{ marginTop: 16 }}>
            Sem implantação, sem contrato mínimo. Primeira mensalidade só
            depois de 30 dias usando.
          </p>
        </RevealV2>

        <RevealV2>
          <div className="v2-pricing">
            {PLANS.map((p) => (
              <div
                key={p.name}
                className={'v2-price-card' + (p.highlight ? ' v2-price-card--hi' : '')}
              >
                {p.highlight && (
                  <div className="v2-price-card__badge">Mais popular</div>
                )}
                <div className="v2-price-card__name">{p.name}</div>
                <div className="v2-price-card__tag">{p.tag}</div>
                <div className="v2-price-card__price-row">
                  <span className="v2-price-card__currency">R$</span>
                  <span className="v2-price-card__price v2-mono">{p.price}</span>
                  <span className="v2-price-card__period">/mês</span>
                </div>
                <a
                  href="#waitlist"
                  className={p.highlight ? 'v2-btn v2-btn--accent' : 'v2-btn v2-btn--ghost'}
                  style={{ width: '100%', justifyContent: 'center', marginBottom: 24 }}
                >
                  {p.cta}
                </a>
                <div className="v2-price-card__features">
                  {p.features.map((f, i) => (
                    <div key={i} className="v2-price-card__feature">
                      <span className="v2-price-card__check" aria-hidden>
                        <svg width="9" height="9" viewBox="0 0 12 12" fill="none">
                          <path d="M2 6l3 3 5-6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                      </span>
                      <span>{f}</span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </RevealV2>
      </div>
    </section>
  )
}
