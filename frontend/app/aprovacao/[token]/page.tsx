import { getAprovacao } from '@/lib/api'
import { AprovacaoView } from '@/components/aprovacao/AprovacaoView'
import { MecanikoLockup } from '@/components/landing/Brand'
import { Icon } from '@/components/primitives/Icon'

interface Props {
  params: Promise<{ token: string }>
}

/* This is a WHITE-LABEL trust surface: the workshop's paying customer
   sees it. The workshop's brand leads (inside AprovacaoView); Mecaniko is
   demoted to a small "powered by" footer. */
function PoweredByFooter() {
  return (
    <footer className="mt-8 pt-5 border-t border-line-soft flex flex-col items-center gap-1.5">
      <span className="text-meta text-ink-6">fornecido por</span>
      <MecanikoLockup iconSize={18} wordSize={13} />
    </footer>
  )
}

export default async function AprovacaoPage({ params }: Props) {
  const { token } = await params

  let data = null
  try {
    data = await getAprovacao(token)
  } catch {
    // Never surface the raw error to the customer.
    data = null
  }

  if (!data) {
    return (
      <main className="min-h-screen bg-bg p-4 max-w-lg mx-auto flex flex-col">
        <div className="mt-16 flex-1 text-center space-y-4">
          <div className="mx-auto w-14 h-14 rounded-full bg-accent-soft flex items-center justify-center text-accent-deep">
            <Icon name="alert-triangle" size={24} />
          </div>
          <p className="text-h3 font-bold text-ink-12">Link indisponível</p>
          <p className="text-body text-ink-7 leading-relaxed max-w-sm mx-auto">
            Este link de aprovação expirou ou não é mais válido. Entre em
            contato com a oficina para receber um novo link de aprovação.
          </p>
        </div>
        <PoweredByFooter />
      </main>
    )
  }

  return (
    <main className="min-h-screen bg-bg p-4 max-w-lg mx-auto pb-10 flex flex-col">
      <div className="flex-1">
        <AprovacaoView token={token} data={data} />
      </div>
      <PoweredByFooter />
    </main>
  )
}
