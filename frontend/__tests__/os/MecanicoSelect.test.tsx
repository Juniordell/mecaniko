import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { MecanicoSelect } from '@/components/os/MecanicoSelect'
import * as api from '@/lib/api'

vi.mock('@/lib/api', () => ({
  getMecanicos: vi.fn(),
  atribuirMecanico: vi.fn(),
}))

const mockMecanicos = [
  { id: 'mec-1', nome: 'João Silva', especialidade: 'Motor', ativo: true },
  { id: 'mec-2', nome: 'Pedro Santos', especialidade: 'Elétrica', ativo: true },
]

describe('MecanicoSelect', () => {
  const onAtribuir = vi.fn()

  beforeEach(() => {
    vi.resetAllMocks()
  })

  it('shows_sem_mecanico_when_no_mechanic_assigned', () => {
    render(
      <MecanicoSelect
        osId="os-001"
        mecanicoId={null}
        mecanicoNome={null}
        onAtribuir={onAtribuir}
      />
    )

    expect(screen.getByText('Sem mecânico')).toBeInTheDocument()
  })

  it('shows_mechanic_name_when_assigned', () => {
    render(
      <MecanicoSelect
        osId="os-001"
        mecanicoId="mec-1"
        mecanicoNome="João Silva"
        onAtribuir={onAtribuir}
      />
    )

    expect(screen.getByText('João Silva')).toBeInTheDocument()
  })

  it('shows_mechanic_list_after_clicking_atribuir', async () => {
    vi.mocked(api.getMecanicos).mockResolvedValue(mockMecanicos)

    render(
      <MecanicoSelect
        osId="os-001"
        mecanicoId={null}
        mecanicoNome={null}
        onAtribuir={onAtribuir}
      />
    )

    await userEvent.click(screen.getByRole('button', { name: /atribuir/i }))

    await waitFor(() => {
      expect(api.getMecanicos).toHaveBeenCalledOnce()
      expect(screen.getByText('João Silva')).toBeInTheDocument()
      expect(screen.getByText('Pedro Santos')).toBeInTheDocument()
    })
  })

  it('selecting_mechanic_calls_atribuirMecanico', async () => {
    vi.mocked(api.getMecanicos).mockResolvedValue(mockMecanicos)
    vi.mocked(api.atribuirMecanico).mockResolvedValue(undefined)

    render(
      <MecanicoSelect
        osId="os-001"
        mecanicoId={null}
        mecanicoNome={null}
        onAtribuir={onAtribuir}
      />
    )

    await userEvent.click(screen.getByRole('button', { name: /atribuir/i }))

    await waitFor(() => {
      expect(screen.getByText('João Silva')).toBeInTheDocument()
    })

    await userEvent.click(screen.getByText('João Silva'))

    expect(api.atribuirMecanico).toHaveBeenCalledOnce()
    expect(api.atribuirMecanico).toHaveBeenCalledWith('os-001', 'mec-1')
  })

  it('selecting_mechanic_calls_onAtribuir_callback', async () => {
    vi.mocked(api.getMecanicos).mockResolvedValue(mockMecanicos)
    vi.mocked(api.atribuirMecanico).mockResolvedValue(undefined)

    render(
      <MecanicoSelect
        osId="os-001"
        mecanicoId={null}
        mecanicoNome={null}
        onAtribuir={onAtribuir}
      />
    )

    await userEvent.click(screen.getByRole('button', { name: /atribuir/i }))

    await waitFor(() => {
      expect(screen.getByText('João Silva')).toBeInTheDocument()
    })

    await userEvent.click(screen.getByText('João Silva'))

    await waitFor(() => {
      expect(onAtribuir).toHaveBeenCalledOnce()
      expect(onAtribuir).toHaveBeenCalledWith('mec-1')
    })
  })

  it('remover_option_calls_atribuirMecanico_with_null', async () => {
    vi.mocked(api.getMecanicos).mockResolvedValue(mockMecanicos)
    vi.mocked(api.atribuirMecanico).mockResolvedValue(undefined)

    render(
      <MecanicoSelect
        osId="os-001"
        mecanicoId="mec-1"
        mecanicoNome="João Silva"
        onAtribuir={onAtribuir}
      />
    )

    await userEvent.click(screen.getByRole('button', { name: /atribuir/i }))

    await waitFor(() => {
      expect(screen.getByText('Remover')).toBeInTheDocument()
    })

    await userEvent.click(screen.getByText('Remover'))

    expect(api.atribuirMecanico).toHaveBeenCalledOnce()
    expect(api.atribuirMecanico).toHaveBeenCalledWith('os-001', null)
  })

  it('remover_option_calls_onAtribuir_with_null', async () => {
    vi.mocked(api.getMecanicos).mockResolvedValue(mockMecanicos)
    vi.mocked(api.atribuirMecanico).mockResolvedValue(undefined)

    render(
      <MecanicoSelect
        osId="os-001"
        mecanicoId="mec-1"
        mecanicoNome="João Silva"
        onAtribuir={onAtribuir}
      />
    )

    await userEvent.click(screen.getByRole('button', { name: /atribuir/i }))

    await waitFor(() => {
      expect(screen.getByText('Remover')).toBeInTheDocument()
    })

    await userEvent.click(screen.getByText('Remover'))

    await waitFor(() => {
      expect(onAtribuir).toHaveBeenCalledOnce()
      expect(onAtribuir).toHaveBeenCalledWith(null)
    })
  })
})
