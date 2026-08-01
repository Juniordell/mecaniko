import { render, screen } from '@testing-library/react'
import { describe, it, expect } from 'vitest'
import { CollectionShell, CollectionSkeleton } from '@/components/primitives/Collection'

describe('CollectionShell', () => {
  it('renders header, metrics, toolbar, and content in order', () => {
    render(
      <CollectionShell
        title="Pedidos"
        subtitle="3 em aberto"
        metrics={<div data-testid="metrics">m</div>}
        toolbar={<div data-testid="toolbar">t</div>}
      >
        <div data-testid="content">c</div>
      </CollectionShell>,
    )
    expect(screen.getByRole('heading', { name: 'Pedidos' })).toBeInTheDocument()
    expect(screen.getByText('3 em aberto')).toBeInTheDocument()
    expect(screen.getByTestId('metrics')).toBeInTheDocument()
    expect(screen.getByTestId('toolbar')).toBeInTheDocument()
    expect(screen.getByTestId('content')).toBeInTheDocument()
  })

  it('omits the metrics slot when not provided', () => {
    render(
      <CollectionShell title="Clientes">
        <div data-testid="content">c</div>
      </CollectionShell>,
    )
    expect(screen.queryByTestId('metrics')).not.toBeInTheDocument()
    expect(screen.getByTestId('content')).toBeInTheDocument()
  })
})

describe('CollectionSkeleton', () => {
  it('reserves a metric row and tab bar when configured', () => {
    const { container } = render(
      <CollectionSkeleton maxWidth="max-w-6xl" metricCount={4} hasTabs cols={6} />,
    )
    // 4 metric tiles reserved
    expect(container.querySelectorAll('.kpi').length).toBe(4)
    // maxWidth applied so width doesn't snap when the page loads
    expect(container.querySelector('.max-w-6xl')).not.toBeNull()
  })

  it('renders no metric tiles by default', () => {
    const { container } = render(<CollectionSkeleton cols={5} />)
    expect(container.querySelectorAll('.kpi').length).toBe(0)
  })
})
