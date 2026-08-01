export type { PixResponse } from '@/lib/types'
import type { PixResponse } from '@/lib/types'
import { useToast } from '@/components/primitives/Toast'
import { Modal } from '@/components/primitives/Modal'
import { Button } from '@/components/primitives/Button'
import { Icon } from '@/components/primitives/Icon'

interface PixModalProps {
  open: boolean
  onClose: () => void
  pix: PixResponse | null
}

export function PixModal({ open, onClose, pix }: PixModalProps) {
  const toast = useToast()
  if (pix === null) return null

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(pix.pix_copia_cola)
      toast.success('Código Pix copiado', 'Agora é só colar no WhatsApp.')
    } catch {
      toast.error('Não foi possível copiar', 'Selecione e copie manualmente.')
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="sm"
      title="Pagamento via Pix"
      subtitle={`${pix.os_numero} · ${pix.valor}`}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Pronto
          </Button>
          <Button variant="primary" onClick={copy} iconLeft={<Icon name="copy" size={14} />}>
            Copiar código
          </Button>
        </>
      }
    >
      <div data-testid="pix-modal" className="space-y-4 text-center">
        <img
          src={`data:image/png;base64,${pix.qr_image_base64}`}
          alt="QR Code Pix"
          className="mx-auto w-48 h-48 rounded-mk-md"
        />
        <div>
          <div className="text-caption text-ink-7 mb-1">Pix copia e cola</div>
          <code className="block text-caption break-all bg-surface-2 border border-line rounded-mk-md p-2.5 text-ink-11">
            {pix.pix_copia_cola}
          </code>
        </div>
      </div>
    </Modal>
  )
}
