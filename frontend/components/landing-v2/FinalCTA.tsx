'use client'

import { useState } from 'react'
import { RevealV2 } from './Reveal'

export function FinalCTA() {
  const [submitted, setSubmitted] = useState(false)
  return (
    <section className="v2-section" id="waitlist">
      <div className="v2-container">
        <RevealV2>
          <div className="v2-cta-final">
            <div className="v2-cta-final__orb" aria-hidden />
            <div className="v2-cta-final__copy">
              <h2 className="v2-cta-final__title">
                Sua oficina merece um sistema desse nível.
              </h2>
              <p className="v2-cta-final__sub">
                Agende uma demonstração de 20 minutos. A gente abre uma OS
                real com você ainda na chamada. Sem compromisso.
              </p>
              {!submitted ? (
                <form
                  className="v2-cta-final__form"
                  onSubmit={(e) => { e.preventDefault(); setSubmitted(true) }}
                >
                  <input
                    required
                    placeholder="Nome da oficina"
                    className="v2-cta-final__input"
                    aria-label="Nome da oficina"
                  />
                  <input
                    required
                    type="tel"
                    placeholder="WhatsApp"
                    className="v2-cta-final__input"
                    inputMode="tel"
                    autoComplete="tel"
                    aria-label="Número de WhatsApp"
                  />
                  <button type="submit" className="v2-btn v2-btn--accent" style={{ height: 48 }}>
                    Agendar →
                  </button>
                </form>
              ) : (
                <div style={{
                  padding: 20, border: '1px solid rgba(255,255,255,0.18)',
                  borderRadius: 12, maxWidth: 520, margin: '0 auto',
                  background: 'rgba(255,255,255,0.04)',
                }}>
                  <div style={{ fontSize: 16, fontWeight: 700, marginBottom: 4 }}>
                    ✓ Pedido recebido.
                  </div>
                  <div style={{ fontSize: 13.5, color: 'rgba(255,255,255,0.65)' }}>
                    Vamos chamar no WhatsApp em até 48h.
                  </div>
                </div>
              )}
              <div className="v2-cta-final__bullets">
                <span className="v2-cta-final__bullet">✓ 30 dias grátis</span>
                <span className="v2-cta-final__bullet">✓ Sem contrato mínimo</span>
                <span className="v2-cta-final__bullet">✓ Cancela quando quiser</span>
              </div>
            </div>
          </div>
        </RevealV2>
      </div>
    </section>
  )
}
