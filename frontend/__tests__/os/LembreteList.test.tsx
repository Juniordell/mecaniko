import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { LembreteList } from '@/components/os/LembreteList'

interface LembreteResponse {
  id: string
  os_id: string
  dias: 30 | 60 | 90
  enviar_em: string
  enviado: boolean
  enviado_em: string | null
  cancelado: boolean
  veiculo_descricao: string
}

const mockLembretes: LembreteResponse[] = [
  {
    id: 'lem-30',
    os_id: 'os-001',
    dias: 30,
    enviar_em: '2026-06-01T10:00:00Z',
    enviado: false,
    enviado_em: null,
    cancelado: false,
    veiculo_descricao: 'Fiat Uno 2015',
  },
  {
    id: 'lem-60',
    os_id: 'os-001',
    dias: 60,
    enviar_em: '2026-07-01T10:00:00Z',
    enviado: true,
    enviado_em: '2026-07-01T11:00:00Z',
    cancelado: false,
    veiculo_descricao: 'Fiat Uno 2015',
  },
  {
    id: 'lem-90',
    os_id: 'os-001',
    dias: 90,
    enviar_em: '2026-07-31T10:00:00Z',
    enviado: false,
    enviado_em: null,
    cancelado: true,
    veiculo_descricao: 'Fiat Uno 2015',
  },
]

describe('LembreteList', () => {
  const onCancel = vi.fn()

  beforeEach(() => {
    vi.resetAllMocks()
  })

  it('renders one row per lembrete', () => {
    render(<LembreteList lembretes={mockLembretes} onCancel={onCancel} />)
    expect(screen.getAllByTestId('lembrete-row')).toHaveLength(3)
  })

  it('shows 30/60/90 day labels', () => {
    render(<LembreteList lembretes={mockLembretes} onCancel={onCancel} />)
    expect(screen.getByText('30 dias')).toBeInTheDocument()
    expect(screen.getByText('60 dias')).toBeInTheDocument()
    expect(screen.getByText('90 dias')).toBeInTheDocument()
  })

  it('shows Pendente badge for unsent, uncancelled lembrete', () => {
    render(<LembreteList lembretes={mockLembretes} onCancel={onCancel} />)
    expect(screen.getByText('Pendente')).toBeInTheDocument()
  })

  it('shows Enviado badge for sent lembrete', () => {
    render(<LembreteList lembretes={mockLembretes} onCancel={onCancel} />)
    expect(screen.getByText('Enviado')).toBeInTheDocument()
  })

  it('shows Cancelado badge for cancelled lembrete', () => {
    render(<LembreteList lembretes={mockLembretes} onCancel={onCancel} />)
    expect(screen.getByText('Cancelado')).toBeInTheDocument()
  })

  it('renders a Cancelar button only for pending lembretes', () => {
    render(<LembreteList lembretes={mockLembretes} onCancel={onCancel} />)
    expect(screen.getAllByRole('button', { name: /cancelar/i })).toHaveLength(1)
  })

  it('calls onCancel with the lembrete id when Cancelar is clicked', async () => {
    onCancel.mockResolvedValue(undefined)
    render(<LembreteList lembretes={mockLembretes} onCancel={onCancel} />)
    await userEvent.click(screen.getByRole('button', { name: /cancelar/i }))
    expect(onCancel).toHaveBeenCalledOnce()
    expect(onCancel).toHaveBeenCalledWith('lem-30')
  })

  it('renders empty state when lembretes is empty array', () => {
    render(<LembreteList lembretes={[]} onCancel={onCancel} />)
    expect(screen.queryAllByTestId('lembrete-row')).toHaveLength(0)
  })
})
