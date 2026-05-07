export type { PixResponse } from '@/lib/types'
import type { PixResponse } from '@/lib/types'
import { useToast } from '@/components/primitives/Toast'

interface PixModalProps {
  open: boolean
  onClose: () => void
  pix: PixResponse | null
}

export function PixModal({ open, onClose, pix }: PixModalProps) {
  const toast = useToast()
  if (!open || pix === null) return null

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(pix.pix_copia_cola)
      toast.success('Código Pix copiado', 'Agora é só colar no WhatsApp.')
    } catch {
      toast.error('Não foi possível copiar', 'Selecione e copie manualmente.')
    }
  }

  return (
    <div data-testid="pix-modal" className="fixed inset-0 bg-black/70 flex items-center justify-center z-50">
      <div className="bg-ink-12 rounded-xl p-6 max-w-sm w-full mx-4 space-y-4 text-offwhite">
        <img
          src={`data:image/png;base64,${pix.qr_image_base64}`}
          alt="QR Pix"
          className="mx-auto w-48 h-48"
        />
        <code className="block text-xs break-all">{pix.pix_copia_cola}</code>
        <button
          onClick={copy}
          className="w-full bg-surface-2 text-ink-12 font-semibold py-2 rounded"
        >
          Copiar código
        </button>
        <button
          onClick={onClose}
          className="w-full bg-yellow text-ink-12 font-semibold py-2 rounded"
        >
          Fechar
        </button>
      </div>
    </div>
  )
}
