import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { CotacaoPanel } from '@/components/os/CotacaoPanel'
import * as api from '@/lib/api'
import { ToastProvider } from '@/components/primitives/Toast'

vi.mock('@/lib/api', () => ({
  getCotacao: vi.fn(),
  pedirPeca: vi.fn(),
  getFornecedores: vi.fn(),
  getIntegrationsStatus: vi.fn(),
}))

const mockCotacaoResponse = {
  query: 'filtro oleo',
  os_id: 'os-123',
  results: [
    {
      supplier_name: 'AutoPeças BR',
      part_description: 'Filtro de óleo 5W30',
      part_number: 'FO-5W30-1L',
      price: '45.00',
      availability: 'Em estoque',
    },
  ],
}

const mockCotacaoResponseThreeResults = {
  query: 'filtro oleo',
  os_id: 'os-123',
  results: [
    {
      supplier_name: 'AutoPeças BR',
      part_description: 'Filtro de óleo 5W30',
      part_number: 'FO-5W30-1L',
      price: '45.00',
      availability: 'Em estoque',
    },
    {
      supplier_name: 'Distribuidora Sul',
      part_description: 'Filtro de óleo sintético',
      part_number: 'FO-SINT-1L',
      price: '62.00',
      availability: 'Em estoque',
    },
    {
      supplier_name: 'Peças & Cia',
      part_description: 'Filtro de óleo original',
      part_number: 'FO-ORI-1L',
      price: '38.50',
      availability: 'Sob encomenda',
    },
  ],
}

const mockPedidoRegistrado = {
  pedido_id: 'ped-1',
  status: 'solicitado' as const,
  fornecedor_whatsapp: null,
  wa_link: null,
}

describe('CotacaoPanel', () => {
  const onAdicionarItem = vi.fn()

  beforeEach(() => {
    vi.resetAllMocks()
    // Panel-open side effects: fornecedores list + integration status.
    // connected: true suppresses the "modo demonstração" banner (which is
    // also role="status" and would collide with the spinner query).
    vi.mocked(api.getFornecedores).mockResolvedValue([])
    vi.mocked(api.getIntegrationsStatus).mockResolvedValue({
      cotacao: { connected: true },
    } as unknown as api.IntegrationsStatus)
  })

  // The panel renders collapsed behind a toggle; open it first.
  async function renderAndOpen() {
    render(<CotacaoPanel osId="os-123" onAdicionarItem={onAdicionarItem} />, { wrapper: ToastProvider })
    await userEvent.click(screen.getByRole('button', { name: /cotar peça em fornecedor/i }))
  }

  async function searchFor(term: string) {
    await userEvent.type(screen.getByPlaceholderText(/ex: filtro de óleo/i), term)
    await userEvent.click(screen.getByRole('button', { name: 'Cotar' }))
  }

  it('renders_search_input_and_button', async () => {
    render(<CotacaoPanel osId="os-123" onAdicionarItem={onAdicionarItem} />, { wrapper: ToastProvider })

    // Collapsed by default: only the toggle is visible.
    expect(screen.getByRole('button', { name: /cotar peça em fornecedor/i })).toBeInTheDocument()
    expect(screen.queryByPlaceholderText(/ex: filtro de óleo/i)).not.toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: /cotar peça em fornecedor/i }))

    expect(screen.getByPlaceholderText(/ex: filtro de óleo/i)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Cotar' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /fechar/i })).toBeInTheDocument()
  })

  it('shows_spinner_while_loading', async () => {
    let resolveSearch!: (value: typeof mockCotacaoResponse) => void
    const searchPromise = new Promise<typeof mockCotacaoResponse>((resolve) => {
      resolveSearch = resolve
    })
    vi.mocked(api.getCotacao).mockReturnValue(searchPromise)

    await renderAndOpen()
    await searchFor('filtro oleo')

    // Spinner must appear before promise resolves
    expect(screen.getByRole('status')).toBeInTheDocument()

    resolveSearch(mockCotacaoResponse)
    await waitFor(() => {
      expect(screen.queryByRole('status')).not.toBeInTheDocument()
    })
  })

  it('renders_result_rows_after_search', async () => {
    vi.mocked(api.getCotacao).mockResolvedValue(mockCotacaoResponseThreeResults)

    await renderAndOpen()
    await searchFor('filtro oleo')

    await waitFor(() => {
      expect(screen.getAllByTestId('cotacao-result-row')).toHaveLength(3)
    })
  })

  it('result_row_displays_supplier_part_and_price', async () => {
    vi.mocked(api.getCotacao).mockResolvedValue(mockCotacaoResponse)

    await renderAndOpen()
    await searchFor('filtro oleo')

    await waitFor(() => {
      expect(screen.getByTestId('cotacao-result-row')).toBeInTheDocument()
    })

    const row = screen.getByTestId('cotacao-result-row')
    expect(row).toHaveTextContent('AutoPeças BR')
    expect(row).toHaveTextContent('Filtro de óleo 5W30')
    // Prices render BR-formatted via fmtBR
    expect(row).toHaveTextContent('R$ 45,00')
  })

  it('adicionar_button_calls_onAdicionarItem', async () => {
    vi.mocked(api.getCotacao).mockResolvedValue(mockCotacaoResponse)

    await renderAndOpen()
    await searchFor('filtro oleo')

    await waitFor(() => {
      expect(screen.getByTestId('cotacao-result-row')).toBeInTheDocument()
    })

    await userEvent.click(screen.getByRole('button', { name: /adicionar ao orçamento/i }))

    expect(onAdicionarItem).toHaveBeenCalledOnce()
    expect(onAdicionarItem).toHaveBeenCalledWith({
      tipo: 'peca',
      descricao: 'Filtro de óleo 5W30',
      quantidade: 1,
      valor_unitario: '45.00',
    })
  })

  it('pedir_button_calls_pedirPeca', async () => {
    vi.mocked(api.getCotacao).mockResolvedValue(mockCotacaoResponse)
    vi.mocked(api.pedirPeca).mockResolvedValue(mockPedidoRegistrado)

    await renderAndOpen()
    await searchFor('filtro oleo')

    await waitFor(() => {
      expect(screen.getByTestId('cotacao-result-row')).toBeInTheDocument()
    })

    // "Pedir" opens a confirmation modal; the request fires on "Enviar pedido".
    // The Modal primitive labels the dialog via aria-labelledby -> title.
    await userEvent.click(screen.getByRole('button', { name: /pedir/i }))
    expect(screen.getByRole('dialog', { name: /pedir peça/i })).toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: /enviar pedido/i }))

    expect(api.pedirPeca).toHaveBeenCalledOnce()
    expect(api.pedirPeca).toHaveBeenCalledWith('os-123', {
      part_number: 'FO-5W30-1L',
      supplier_name: 'AutoPeças BR',
      part_description: 'Filtro de óleo 5W30',
      price: '45.00',
      quantidade: 1,
      fornecedor_id: null,
      fornecedor_whatsapp: null,
      salvar_fornecedor: true,
    })
  })

  it('pedir_shows_solicitado_on_success', async () => {
    vi.mocked(api.getCotacao).mockResolvedValue(mockCotacaoResponse)
    vi.mocked(api.pedirPeca).mockResolvedValue(mockPedidoRegistrado)

    await renderAndOpen()
    await searchFor('filtro oleo')

    await waitFor(() => {
      expect(screen.getByTestId('cotacao-result-row')).toBeInTheDocument()
    })

    await userEvent.click(screen.getByRole('button', { name: /pedir/i }))
    await userEvent.click(screen.getByRole('button', { name: /enviar pedido/i }))

    // Row swaps its action buttons for the pedido status line, and a toast confirms.
    await waitFor(() => {
      const row = screen.getByTestId('cotacao-result-row')
      expect(row).toHaveTextContent('Pedido registrado')
    })
    expect(screen.getByText('Pedido criado')).toBeInTheDocument()
  })
})
