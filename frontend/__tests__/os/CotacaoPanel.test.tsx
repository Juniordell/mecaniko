import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { CotacaoPanel } from '@/components/os/CotacaoPanel'
import * as api from '@/lib/api'
import { ToastProvider } from '@/components/primitives/Toast'

vi.mock('@/lib/api', () => ({
  getCotacao: vi.fn(),
  pedirPeca: vi.fn(),
  addItemOS: vi.fn(),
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

describe('CotacaoPanel', () => {
  const onAdicionarItem = vi.fn()

  beforeEach(() => {
    vi.resetAllMocks()
  })

  it('renders_search_input_and_button', () => {
    render(<CotacaoPanel osId="os-123" onAdicionarItem={onAdicionarItem} />, { wrapper: ToastProvider })

    expect(screen.getByRole('heading', { name: /buscar peça/i })).toBeInTheDocument()
    expect(screen.getByPlaceholderText('Ex: filtro de óleo')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /buscar/i })).toBeInTheDocument()
  })

  it('shows_spinner_while_loading', async () => {
    let resolveSearch!: (value: typeof mockCotacaoResponse) => void
    const searchPromise = new Promise<typeof mockCotacaoResponse>((resolve) => {
      resolveSearch = resolve
    })
    vi.mocked(api.getCotacao).mockReturnValue(searchPromise)

    render(<CotacaoPanel osId="os-123" onAdicionarItem={onAdicionarItem} />, { wrapper: ToastProvider })

    const input = screen.getByPlaceholderText('Ex: filtro de óleo')
    await userEvent.type(input, 'filtro oleo')
    await userEvent.click(screen.getByRole('button', { name: /buscar/i }))

    // Spinner must appear before promise resolves
    expect(screen.getByRole('status')).toBeInTheDocument()

    resolveSearch(mockCotacaoResponse)
  })

  it('renders_result_rows_after_search', async () => {
    vi.mocked(api.getCotacao).mockResolvedValue(mockCotacaoResponseThreeResults)

    render(<CotacaoPanel osId="os-123" onAdicionarItem={onAdicionarItem} />, { wrapper: ToastProvider })

    const input = screen.getByPlaceholderText('Ex: filtro de óleo')
    await userEvent.type(input, 'filtro oleo')
    await userEvent.click(screen.getByRole('button', { name: /buscar/i }))

    await waitFor(() => {
      expect(screen.getAllByTestId('cotacao-result-row')).toHaveLength(3)
    })
  })

  it('result_row_displays_supplier_part_and_price', async () => {
    vi.mocked(api.getCotacao).mockResolvedValue(mockCotacaoResponse)

    render(<CotacaoPanel osId="os-123" onAdicionarItem={onAdicionarItem} />, { wrapper: ToastProvider })

    const input = screen.getByPlaceholderText('Ex: filtro de óleo')
    await userEvent.type(input, 'filtro oleo')
    await userEvent.click(screen.getByRole('button', { name: /buscar/i }))

    await waitFor(() => {
      expect(screen.getByTestId('cotacao-result-row')).toBeInTheDocument()
    })

    const row = screen.getByTestId('cotacao-result-row')
    expect(row).toHaveTextContent('AutoPeças BR')
    expect(row).toHaveTextContent('Filtro de óleo 5W30')
    expect(row).toHaveTextContent('45.00')
  })

  it('adicionar_button_calls_onAdicionarItem', async () => {
    vi.mocked(api.getCotacao).mockResolvedValue(mockCotacaoResponse)

    render(<CotacaoPanel osId="os-123" onAdicionarItem={onAdicionarItem} />, { wrapper: ToastProvider })

    const input = screen.getByPlaceholderText('Ex: filtro de óleo')
    await userEvent.type(input, 'filtro oleo')
    await userEvent.click(screen.getByRole('button', { name: /buscar/i }))

    await waitFor(() => {
      expect(screen.getByTestId('cotacao-result-row')).toBeInTheDocument()
    })

    await userEvent.click(screen.getByRole('button', { name: /adicionar/i }))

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
    vi.mocked(api.pedirPeca).mockResolvedValue({ status: 'ok' })

    render(<CotacaoPanel osId="os-123" onAdicionarItem={onAdicionarItem} />, { wrapper: ToastProvider })

    const input = screen.getByPlaceholderText('Ex: filtro de óleo')
    await userEvent.type(input, 'filtro oleo')
    await userEvent.click(screen.getByRole('button', { name: /buscar/i }))

    await waitFor(() => {
      expect(screen.getByTestId('cotacao-result-row')).toBeInTheDocument()
    })

    await userEvent.click(screen.getByRole('button', { name: /pedir/i }))

    expect(api.pedirPeca).toHaveBeenCalledOnce()
    expect(api.pedirPeca).toHaveBeenCalledWith('os-123', {
      part_number: 'FO-5W30-1L',
      supplier_name: 'AutoPeças BR',
      part_description: 'Filtro de óleo 5W30',
      price: '45.00',
    })
  })

  it('pedir_shows_solicitado_on_success', async () => {
    vi.mocked(api.getCotacao).mockResolvedValue(mockCotacaoResponse)
    vi.mocked(api.pedirPeca).mockResolvedValue({ status: 'ok' })

    render(<CotacaoPanel osId="os-123" onAdicionarItem={onAdicionarItem} />, { wrapper: ToastProvider })

    const input = screen.getByPlaceholderText('Ex: filtro de óleo')
    await userEvent.type(input, 'filtro oleo')
    await userEvent.click(screen.getByRole('button', { name: /buscar/i }))

    await waitFor(() => {
      expect(screen.getByTestId('cotacao-result-row')).toBeInTheDocument()
    })

    await userEvent.click(screen.getByRole('button', { name: /pedir/i }))

    await waitFor(() => {
      const row = screen.getByTestId('cotacao-result-row')
      expect(row).toHaveTextContent('Pedido solicitado!')
    })
  })
})
