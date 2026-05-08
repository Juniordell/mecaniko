/**
 * Slim top bar with infinite-scrolling status events. Pure CSS marquee
 * — no React state, no JS animation loops. Pauses on hover.
 *
 * The events below are illustrative (anonymized OS numbers + Brazilian
 * cities). They render twice in the track so the loop is seamless.
 */
type EventKind = 'success' | 'pending' | 'info'

const EVENTS: Array<{ k: EventKind; msg: string; when: string }> = [
  { k: 'success', msg: 'OS #4827 paga via Pix', when: 'Porto Alegre · agora' },
  { k: 'info',    msg: 'Cotação enviada a 4 fornecedores', when: 'Canoas · 1 min' },
  { k: 'success', msg: 'Orçamento aprovado em 2m43s', when: 'Bento Gonçalves · 3 min' },
  { k: 'pending', msg: 'Aguardando peça · Bomba d\'água', when: 'Sarandi · 4 min' },
  { k: 'success', msg: 'Lembrete de revisão enviado', when: 'Tristeza · 5 min' },
  { k: 'info',    msg: 'NFS-e #00428 emitida', when: 'Centro · 6 min' },
  { k: 'success', msg: 'OS #4831 finalizada', when: 'Cidade Baixa · 8 min' },
  { k: 'info',    msg: 'Mecânico atribuído · Adriano', when: 'Floresta · 9 min' },
  { k: 'success', msg: 'Cliente confirmou agendamento', when: 'Menino Deus · 11 min' },
  { k: 'pending', msg: 'Aguardando aprovação', when: 'Petrópolis · 12 min' },
]

function dotClass(k: EventKind): string {
  if (k === 'success') return 'v2-ticker__dot v2-ticker__dot--green'
  if (k === 'info') return 'v2-ticker__dot v2-ticker__dot--blue'
  return 'v2-ticker__dot'
}

export function LiveTicker() {
  // Render the list twice so the CSS animation can loop seamlessly.
  const all = [...EVENTS, ...EVENTS]
  return (
    <div className="v2-ticker" role="log" aria-label="Atividade ao vivo">
      <div className="v2-ticker__track">
        {all.map((e, i) => (
          <span key={i} className="v2-ticker__item">
            <span className={dotClass(e.k)} aria-hidden />
            <span>{e.msg}</span>
            <span className="v2-ticker__when">· {e.when}</span>
          </span>
        ))}
      </div>
    </div>
  )
}
