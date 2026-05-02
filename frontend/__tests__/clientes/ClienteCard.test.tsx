import { render, screen } from '@testing-library/react'
import { describe, it, expect } from 'vitest'
import { ClienteCard } from '@/components/clientes/ClienteCard'
import type { ClienteListItem } from '@/components/clientes/ClienteCard'

const clienteBase: ClienteListItem = {
  id: 'cli-001',
  nome: 'João da Silva',
  telefone: '(51) 99999-1234',
  ultima_visita: '2026-04-10',
  total_gasto: 'R$ 1.200,00',
  total_os: 3,
}

describe('ClienteCard', () => {
  it('renders the cliente nome', () => {
    render(<ClienteCard cliente={clienteBase} />)
    expect(screen.getByText('João da Silva')).toBeInTheDocument()
  })

  it('renders the cliente telefone', () => {
    render(<ClienteCard cliente={clienteBase} />)
    expect(screen.getByText('(51) 99999-1234')).toBeInTheDocument()
  })

  it('renders total_os as "X OS"', () => {
    render(<ClienteCard cliente={clienteBase} />)
    expect(screen.getByText('3 OS')).toBeInTheDocument()
  })

  it('renders the ultima_visita date when provided', () => {
    render(<ClienteCard cliente={clienteBase} />)
    expect(screen.getByText('2026-04-10')).toBeInTheDocument()
  })

  it('renders "Nunca" when ultima_visita is null', () => {
    const cliente: ClienteListItem = { ...clienteBase, ultima_visita: null }
    render(<ClienteCard cliente={cliente} />)
    expect(screen.getByText('Nunca')).toBeInTheDocument()
  })

  it('does not render the date when ultima_visita is null', () => {
    const cliente: ClienteListItem = { ...clienteBase, ultima_visita: null }
    render(<ClienteCard cliente={cliente} />)
    expect(screen.queryByText('2026-04-10')).not.toBeInTheDocument()
  })

  it('renders total_os as "1 OS" for a single order', () => {
    const cliente: ClienteListItem = { ...clienteBase, total_os: 1 }
    render(<ClienteCard cliente={cliente} />)
    expect(screen.getByText('1 OS')).toBeInTheDocument()
  })

  it('renders the total_gasto value', () => {
    render(<ClienteCard cliente={clienteBase} />)
    expect(screen.getByText('R$ 1.200,00')).toBeInTheDocument()
  })
})
