'use client'

import { useState } from 'react'
import { RevealV2 } from './Reveal'

const ITEMS = [
  { q: 'Funciona no celular?', a: 'Funciona inteiro pelo celular. O mecânico abre OS, fotografa, dita por voz. O dono vê o dashboard. Computador é opcional.' },
  { q: 'Quanto tempo leva pra implantar?', a: 'Onboarding por vídeo de 8 minutos. No primeiro dia você abre OS de verdade. Em 30 dias o dashboard tem dado suficiente.' },
  { q: 'Vou perder os dados que tenho hoje?', a: 'Não. Importamos planilha, caderno digitalizado ou base de outro sistema. Cliente, veículo e histórico de OS entram na primeira semana.' },
  { q: 'Meus mecânicos não gostam de tecnologia. Vão usar?', a: 'A interface é desenhada para mecânico, não para TI. Foto, voz e três toques. A maioria abre a primeira OS sozinho ainda no primeiro dia.' },
  { q: 'E se eu cancelar? Levo os dados?', a: 'Sem contrato mínimo. Cancela quando quiser. Seus dados saem em CSV ou JSON, a qualquer hora.' },
  { q: 'Quem está por trás?', a: 'Time pequeno em Porto Alegre. Fundador veio de produto, CTO de fintech. Sem capital de risco apressando — receita primeiro.' },
]

export function FAQ() {
  const [open, setOpen] = useState(0)
  return (
    <section className="v2-section" id="faq">
      <div className="v2-container" style={{ maxWidth: 880 }}>
        <RevealV2 style={{ textAlign: 'center', marginBottom: 48 }}>
          <span className="v2-eyebrow">
            <span className="v2-eyebrow__pulse" aria-hidden />
            Perguntas frequentes
          </span>
          <h2 className="v2-h1" style={{ marginTop: 8 }}>
            Tudo que você precisa saber.
          </h2>
        </RevealV2>

        <RevealV2>
          <div className="v2-faq">
            {ITEMS.map((it, i) => {
              const expanded = open === i
              return (
                <div key={i} className="v2-faq__item">
                  <button
                    onClick={() => setOpen(expanded ? -1 : i)}
                    className="v2-faq__btn"
                    aria-expanded={expanded}
                  >
                    <span>{it.q}</span>
                    <span className="v2-faq__icon" aria-hidden>+</span>
                  </button>
                  <div className={'v2-faq__panel' + (expanded ? ' is-open' : '')}>
                    <div className="v2-faq__panel-inner">
                      <div className="v2-faq__answer">{it.a}</div>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        </RevealV2>
      </div>
    </section>
  )
}
