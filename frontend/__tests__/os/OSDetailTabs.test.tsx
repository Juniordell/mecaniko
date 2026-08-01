import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import type { ReactNode } from 'react'
import OSDetailPage from '@/app/(app)/os/[id]/page'
import { ToastProvider } from '@/components/primitives/Toast'
import { ConfirmProvider } from '@/components/primitives/Confirm'

vi.mock('next/navigation', () => ({
  useParams: () => ({ id: 'os-1' }),
}))

vi.mock('@/lib/cache', () => ({
  mutateOSList: vi.fn(),
  mutateDashboard: vi.fn(),
}))

const mockOS = {
  id: 'os-1',
  numero: 'OS-0001',
  status: 'rascunho',
  cliente_nome: 'João',
  veiculo_marca: 'Fiat',
  veiculo_modelo: 'Uno',
  veiculo_ano: 2015,
  veiculo_placa: 'ABC1D23',
  veiculo_cor: 'Prata',
  quilometragem: 90000,
  mecanico_id: null,
  mecanico_nome: null,
  descricao_estruturada: null,
  total: '150.00',
  total_pecas: '100.00',
  total_mao_obra: '50.00',
  desconto: '0',
  itens: [],
  fotos: [],
  nfse_numero: null,
  token_expira_em: null,
}

vi.mock('@/lib/api', () => ({
  getOS: vi.fn(() => Promise.resolve(mockOS)),
  getLembretes: vi.fn(() => Promise.resolve([])),
  getVeiculoByPlaca: vi.fn(() => Promise.resolve(null)),
  getMecanicos: vi.fn(() => Promise.resolve([])),
  atribuirMecanico: vi.fn(),
  enviarAprovacao: vi.fn(),
  addItem: vi.fn(),
  updateItem: vi.fn(),
  deleteItem: vi.fn(),
  iniciarOS: vi.fn(),
  concluirOS: vi.fn(),
  pagarOS: vi.fn(),
  cancelarOS: vi.fn(),
  atualizarDesconto: vi.fn(),
  downloadOrcamentoPdf: vi.fn(),
  downloadReciboPdf: vi.fn(),
  getPixOS: vi.fn(),
  cancelLembrete: vi.fn(),
}))

const Providers = ({ children }: { children: ReactNode }) => (
  <ToastProvider>
    <ConfirmProvider>{children}</ConfirmProvider>
  </ToastProvider>
)

describe('OS detail — tabbed sections', () => {
  beforeEach(() => vi.clearAllMocks())

  it('renders a tablist with the four sections, Orçamento active', async () => {
    render(<OSDetailPage />, { wrapper: Providers })
    // Persistent identity header is present regardless of tab
    await waitFor(() => expect(screen.getByText('Fiat Uno 2015')).toBeInTheDocument())

    const tablist = screen.getByRole('tablist', { name: /seções da ordem/i })
    expect(tablist).toBeInTheDocument()
    expect(screen.getByRole('tab', { name: /orçamento/i })).toHaveAttribute('aria-selected', 'true')
    expect(screen.getByRole('tab', { name: /peças/i })).toBeInTheDocument()
    expect(screen.getByRole('tab', { name: /mídia/i })).toBeInTheDocument()
    expect(screen.getByRole('tab', { name: /histórico/i })).toBeInTheDocument()

    // Orçamento panel shows the line-item section
    expect(screen.getByText('Itens do orçamento')).toBeInTheDocument()
  })

  it('switches to Histórico and shows its empty state, hiding Orçamento', async () => {
    const user = userEvent.setup()
    render(<OSDetailPage />, { wrapper: Providers })
    await waitFor(() => expect(screen.getByText('Itens do orçamento')).toBeInTheDocument())

    await user.click(screen.getByRole('tab', { name: /histórico/i }))

    expect(screen.getByText('Sem histórico ainda')).toBeInTheDocument()
    // Orçamento panel content is unmounted while Histórico is active
    expect(screen.queryByText('Itens do orçamento')).not.toBeInTheDocument()
  })

  it('switches to Mídia and shows the photo section', async () => {
    const user = userEvent.setup()
    render(<OSDetailPage />, { wrapper: Providers })
    await waitFor(() => expect(screen.getByText('Itens do orçamento')).toBeInTheDocument())

    await user.click(screen.getByRole('tab', { name: /mídia/i }))

    expect(screen.getByText('Fotos e mídia')).toBeInTheDocument()
  })
})
