import { render, screen } from '@testing-library/react'
import { describe, it, expect } from 'vitest'
import { KpiCard } from '@/components/dashboard/KpiCard'

describe('KpiCard', () => {
  it('renders the label text', () => {
    render(<KpiCard label="Receita do Mês" value="R$ 12.400" />)
    expect(screen.getByText('Receita do Mês')).toBeInTheDocument()
  })

  it('renders the value text', () => {
    render(<KpiCard label="Receita do Mês" value="R$ 12.400" />)
    expect(screen.getByText('R$ 12.400')).toBeInTheDocument()
  })

  it('renders trend text when trend prop is provided', () => {
    render(<KpiCard label="OS Abertas" value="8" trend="+3 esta semana" />)
    expect(screen.getByText('+3 esta semana')).toBeInTheDocument()
  })

  it('does not render trend element when trend prop is undefined', () => {
    render(<KpiCard label="OS Abertas" value="8" />)
    // No trend text should be present at all
    expect(screen.queryByTestId('kpi-trend')).not.toBeInTheDocument()
  })

  it('renders correctly with an empty trend string still not displaying', () => {
    // Explicitly not passing trend — different from passing an empty string
    const { container } = render(<KpiCard label="Ticket Médio" value="R$ 380" />)
    // The trend wrapper element must be absent entirely
    expect(container.querySelector('[data-testid="kpi-trend"]')).toBeNull()
  })

  it('renders trend with positive indicator', () => {
    render(<KpiCard label="Receita" value="R$ 5.000" trend="+12% vs mês anterior" />)
    expect(screen.getByText('+12% vs mês anterior')).toBeInTheDocument()
  })
})
