import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { PixModal } from '@/components/os/PixModal'
import { ToastProvider } from '@/components/primitives/Toast'
import type { PixResponse } from '@/components/os/PixModal'

const mockPix: PixResponse = {
  pix_copia_cola: '00020126330014BR.GOV.BCB.PIX0111999999999952040000530398654071500005802BR5925Mecaniko6009Sao Paulo62070503***6304ABCD',
  qr_image_base64: 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwADhQGAWjR9awAAAABJRU5ErkJggg==',
  valor: 'R$ 350,00',
  os_numero: 'OS-0042',
}

// Mock clipboard — FR-04
const writeTextMock = vi.fn().mockResolvedValue(undefined)

describe('PixModal', () => {
  const onClose = vi.fn()

  beforeEach(() => {
    vi.resetAllMocks()
    vi.stubGlobal('navigator', { clipboard: { writeText: writeTextMock } })
  })

  it('renders nothing when open is false', () => {
    const { container } = render(
      <PixModal open={false} onClose={onClose} pix={mockPix} />, { wrapper: ToastProvider })
    // The modal content must not be visible
    expect(screen.queryByText(mockPix.pix_copia_cola)).not.toBeInTheDocument()
    expect(container.querySelector('[data-testid="pix-modal"]')).toBeNull()
  })

  it('renders nothing when open is false even with pix data', () => {
    render(<PixModal open={false} onClose={onClose} pix={mockPix} />, { wrapper: ToastProvider })
    expect(screen.queryByText('OS-0042')).not.toBeInTheDocument()
  })

  it('renders the pix_copia_cola string when open is true', () => {
    render(<PixModal open={true} onClose={onClose} pix={mockPix} />, { wrapper: ToastProvider })
    expect(screen.getByText(mockPix.pix_copia_cola)).toBeInTheDocument()
  })

  it('renders an img with src starting with data:image/png;base64, when open is true', () => {
    render(<PixModal open={true} onClose={onClose} pix={mockPix} />, { wrapper: ToastProvider })
    const img = screen.getByRole('img')
    expect(img).toHaveAttribute('src', expect.stringContaining('data:image/png;base64,'))
  })

  it('the qr image src contains the base64 payload', () => {
    render(<PixModal open={true} onClose={onClose} pix={mockPix} />, { wrapper: ToastProvider })
    const img = screen.getByRole('img')
    expect(img.getAttribute('src')).toBe(`data:image/png;base64,${mockPix.qr_image_base64}`)
  })

  it('calls onClose when the fechar button is clicked', async () => {
    render(<PixModal open={true} onClose={onClose} pix={mockPix} />, { wrapper: ToastProvider })
    const fecharBtn = screen.getByRole('button', { name: /fechar/i })
    await userEvent.click(fecharBtn)
    expect(onClose).toHaveBeenCalledOnce()
  })

  it('renders nothing when open is true but pix is null', () => {
    const { container } = render(
      <PixModal open={true} onClose={onClose} pix={null} />, { wrapper: ToastProvider })
    expect(screen.queryByRole('img')).not.toBeInTheDocument()
    expect(container.querySelector('[data-testid="pix-modal"]')).toBeNull()
  })

  // FR-04: "Copiar código" button — RED tests (button not yet implemented)
  it('renders a "Copiar código" button when open is true', () => {
    render(<PixModal open={true} onClose={onClose} pix={mockPix} />, { wrapper: ToastProvider })
    expect(screen.getByRole('button', { name: /copiar/i })).toBeInTheDocument()
  })

  it('copies pix_copia_cola to clipboard when "Copiar código" is clicked', async () => {
    render(<PixModal open={true} onClose={onClose} pix={mockPix} />, { wrapper: ToastProvider })
    const copyBtn = screen.getByRole('button', { name: /copiar/i })
    await userEvent.click(copyBtn)
    expect(writeTextMock).toHaveBeenCalledWith(mockPix.pix_copia_cola)
  })
})
