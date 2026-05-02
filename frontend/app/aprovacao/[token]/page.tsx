import { getAprovacao } from '@/lib/api'
import { AprovacaoView } from '@/components/aprovacao/AprovacaoView'

interface Props {
  params: Promise<{ token: string }>
}

export default async function AprovacaoPage({ params }: Props) {
  const { token } = await params

  let data = null
  let errorMsg = ''
  try {
    data = await getAprovacao(token)
  } catch (err) {
    errorMsg = String(err)
  }

  if (errorMsg || !data) {
    return (
      <main className="min-h-screen bg-gray-950 text-white p-4 max-w-lg mx-auto">
        <div className="mt-16 text-center space-y-2">
          <p className="text-2xl">⚠️</p>
          <p className="text-lg font-semibold text-red-400">Link inválido ou expirado</p>
          <p className="text-sm text-gray-400">
            Este link de aprovação não existe ou já expirou.
          </p>
        </div>
      </main>
    )
  }

  return (
    <main className="min-h-screen bg-gray-950 text-white p-4 max-w-lg mx-auto">
      <AprovacaoView token={token} data={data} />
    </main>
  )
}
