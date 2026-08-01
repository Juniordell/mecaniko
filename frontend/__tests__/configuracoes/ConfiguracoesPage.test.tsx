import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import ConfiguracoesPage from '@/app/(app)/configuracoes/page'
import { getMe, patchMe } from '@/lib/api'
import { useRouter } from 'next/navigation'
import type { ReactNode } from 'react'
import { ToastProvider } from '@/components/primitives/Toast'
import { ConfirmProvider } from '@/components/primitives/Confirm'

vi.mock('@/lib/api', () => ({
  getMe: vi.fn(),
  patchMe: vi.fn(),
  getIntegrationsStatus: vi.fn(),
  uploadLogo: vi.fn(),
  deleteLogo: vi.fn(),
}))

vi.mock('next/navigation', () => ({
  useRouter: vi.fn(),
}))

const Providers = ({ children }: { children: ReactNode }) => (
  <ToastProvider>
    <ConfirmProvider>{children}</ConfirmProvider>
  </ToastProvider>
)

const mockMe = {
  nome: 'Tork Auto',
  email: 'tork@test.com',
  pix_key: 'pix-123',
  cnpj: '12.345.678/0001-99',
  logo_url: null,
}

// The page is split into sections behind a side nav: "Oficina" (nome/CNPJ)
// is the default; the Pix key lives in "Fiscal e pagamento".
async function goToFiscal() {
  await userEvent.click(screen.getByRole('button', { name: /fiscal e pagamento/i }))
}

describe('ConfiguracoesPage', () => {
  beforeEach(() => {
    vi.resetAllMocks()
    vi.mocked(useRouter).mockReturnValue({ push: vi.fn(), replace: vi.fn() } as any)
    // The page now writes the active tab to ?tab= (back/forward + deep
    // links). jsdom persists window.location across tests in a file, so a
    // prior test's goToFiscal would leak ?tab=fiscal into the next test's
    // initial section. Reset to a clean URL so each test starts on Oficina.
    window.history.replaceState(null, '', '/configuracoes')
  })

  it('prefills_form_with_getMe_data', async () => {
    vi.mocked(getMe).mockResolvedValue(mockMe as any)

    render(<ConfiguracoesPage />, { wrapper: Providers })

    await waitFor(() => {
      expect(screen.getByLabelText(/nome/i)).toHaveValue('Tork Auto')
    })

    await goToFiscal()
    expect(screen.getByLabelText(/chave pix/i)).toHaveValue('pix-123')
  })

  it('submit_calls_patchMe_with_form_values', async () => {
    vi.mocked(getMe).mockResolvedValue(mockMe as any)
    vi.mocked(patchMe).mockResolvedValue(mockMe as any)

    render(<ConfiguracoesPage />, { wrapper: Providers })

    await waitFor(() => {
      expect(screen.getByLabelText(/nome/i)).toHaveValue('Tork Auto')
    })

    await userEvent.clear(screen.getByLabelText(/nome/i))
    await userEvent.type(screen.getByLabelText(/nome/i), 'Nova Oficina')

    await userEvent.click(screen.getByRole('button', { name: /salvar/i }))

    await waitFor(() => {
      expect(patchMe).toHaveBeenCalledWith(expect.objectContaining({ nome: 'Nova Oficina' }))
    })
  })

  it('shows_salvo_on_success', async () => {
    vi.mocked(getMe).mockResolvedValue(mockMe as any)
    vi.mocked(patchMe).mockResolvedValue(mockMe as any)

    render(<ConfiguracoesPage />, { wrapper: Providers })

    await waitFor(() => {
      expect(screen.getByLabelText(/nome/i)).toHaveValue('Tork Auto')
    })

    await userEvent.click(screen.getByRole('button', { name: /salvar/i }))

    await waitFor(() => {
      expect(screen.getByText(/salvo!/i)).toBeInTheDocument()
    })
  })

  it('save_button_disabled_while_pending', async () => {
    vi.mocked(getMe).mockResolvedValue(mockMe as any)
    vi.mocked(patchMe).mockReturnValue(new Promise(() => {}))

    render(<ConfiguracoesPage />, { wrapper: Providers })

    await waitFor(() => {
      expect(screen.getByLabelText(/nome/i)).toHaveValue('Tork Auto')
    })

    await userEvent.click(screen.getByRole('button', { name: /salvar/i }))

    expect(screen.getByRole('button', { name: /salvando/i })).toBeDisabled()
  })

  it('renders_nome_pixkey_cnpj_inputs', async () => {
    vi.mocked(getMe).mockResolvedValue(mockMe as any)

    render(<ConfiguracoesPage />, { wrapper: Providers })

    await waitFor(() => {
      expect(screen.getByLabelText(/nome/i)).toBeInTheDocument()
      expect(screen.getByLabelText(/cnpj/i)).toBeInTheDocument()
    })

    await goToFiscal()
    expect(screen.getByLabelText(/chave pix/i)).toBeInTheDocument()
  })
})
