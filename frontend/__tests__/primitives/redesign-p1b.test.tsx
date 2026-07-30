import { beforeAll, describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { Menu } from '@/components/primitives/Menu'
import { Combobox } from '@/components/primitives/Combobox'
import { Tooltip, TooltipProvider } from '@/components/primitives/Tooltip'
import { DataTable, type Column } from '@/components/primitives/DataTable'

// jsdom shims required by cmdk (scrollIntoView) and Radix/floating-ui
// (ResizeObserver). Harmless no-ops.
beforeAll(() => {
  Element.prototype.scrollIntoView = vi.fn()
  if (!globalThis.ResizeObserver) {
    globalThis.ResizeObserver = class {
      observe() {}
      unobserve() {}
      disconnect() {}
    } as unknown as typeof ResizeObserver
  }
})

// Radix overlays set pointer-events on body; disable the check.
const user = () => userEvent.setup({ pointerEventsCheck: 0 })

describe('Menu', () => {
  it('opens, fires onSelect, and styles danger items', async () => {
    const u = user()
    const onEdit = vi.fn()
    const onDelete = vi.fn()
    render(
      <Menu
        trigger={<button type="button">Ações</button>}
        items={[
          { label: 'Editar', onSelect: onEdit },
          'separator',
          { label: 'Excluir', tone: 'danger', onSelect: onDelete },
        ]}
      />,
    )
    await u.click(screen.getByRole('button', { name: 'Ações' }))
    expect(await screen.findByRole('menu')).toBeInTheDocument()
    expect(screen.getByRole('menuitem', { name: 'Excluir' }).className).toContain('text-red-deep')
    await u.click(screen.getByRole('menuitem', { name: 'Editar' }))
    expect(onEdit).toHaveBeenCalledTimes(1)
    expect(onDelete).not.toHaveBeenCalled()
    expect(screen.queryByRole('menu')).not.toBeInTheDocument()
  })
})

describe('Combobox', () => {
  function Harness() {
    const [v, setV] = useState<string | null>(null)
    return (
      <Combobox
        aria-label="Mecânico"
        value={v}
        onChange={setV}
        placeholder="Escolher mecânico"
        options={[
          { value: 'm1', label: 'Carlos' },
          { value: 'm2', label: 'Marina' },
        ]}
      />
    )
  }

  it('filters options and selects one', async () => {
    const u = user()
    render(<Harness />)
    const trigger = screen.getByRole('combobox', { name: 'Mecânico' })
    expect(trigger).toHaveTextContent('Escolher mecânico')
    await u.click(trigger)
    expect(await screen.findByRole('option', { name: /Carlos/ })).toBeInTheDocument()
    await u.keyboard('mar')
    expect(screen.queryByRole('option', { name: /Carlos/ })).not.toBeInTheDocument()
    await u.click(screen.getByRole('option', { name: /Marina/ }))
    expect(screen.getByRole('combobox', { name: 'Mecânico' })).toHaveTextContent('Marina')
  })

  it('shows the empty message when nothing matches', async () => {
    const u = user()
    render(<Harness />)
    await u.click(screen.getByRole('combobox', { name: 'Mecânico' }))
    await u.keyboard('zzz')
    expect(await screen.findByText('Nenhum resultado')).toBeInTheDocument()
  })
})

describe('Tooltip', () => {
  it('shows content on keyboard focus', async () => {
    const u = user()
    render(
      <TooltipProvider>
        <Tooltip content="Imprimir OS">
          <button type="button" aria-label="Imprimir">
            P
          </button>
        </Tooltip>
      </TooltipProvider>,
    )
    await u.tab()
    expect(await screen.findByRole('tooltip')).toHaveTextContent('Imprimir OS')
  })
})

describe('DataTable v2', () => {
  type Row = { id: string; nome: string }
  const columns: Column<Row>[] = [
    { key: 'nome', header: 'Nome', sortable: true, render: (r) => r.nome },
  ]
  const rows = (n: number): Row[] =>
    Array.from({ length: n }, (_, i) => ({ id: String(i), nome: `Item ${i + 1}` }))

  it('renders error state with retry', async () => {
    const u = user()
    const onRetry = vi.fn()
    render(
      <DataTable
        columns={columns}
        rows={[]}
        getRowKey={(r) => r.id}
        error="Não foi possível carregar."
        onRetry={onRetry}
      />,
    )
    expect(screen.getByRole('alert')).toHaveTextContent('Não foi possível carregar.')
    await u.click(screen.getByRole('button', { name: 'Tentar novamente' }))
    expect(onRetry).toHaveBeenCalledTimes(1)
  })

  it('exposes aria-sort and toggles direction through onSort', async () => {
    const u = user()
    const onSort = vi.fn()
    const { rerender } = render(
      <DataTable columns={columns} rows={rows(2)} getRowKey={(r) => r.id} onSort={onSort} />,
    )
    await u.click(screen.getByRole('button', { name: 'Nome' }))
    expect(onSort).toHaveBeenCalledWith('nome', 'asc')
    rerender(
      <DataTable
        columns={columns}
        rows={rows(2)}
        getRowKey={(r) => r.id}
        onSort={onSort}
        sortKey="nome"
        sortDir="asc"
      />,
    )
    expect(screen.getByRole('columnheader', { name: /Nome/ })).toHaveAttribute(
      'aria-sort',
      'ascending',
    )
    await u.click(screen.getByRole('button', { name: /Nome/ }))
    expect(onSort).toHaveBeenLastCalledWith('nome', 'desc')
  })

  it('paginates with boundaries and range label', async () => {
    const u = user()
    render(<DataTable columns={columns} rows={rows(25)} getRowKey={(r) => r.id} pageSize={10} />)
    expect(screen.getByText('Mostrando 1–10 de 25')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Anterior' })).toBeDisabled()
    await u.click(screen.getByRole('button', { name: 'Próxima' }))
    expect(screen.getByText('Mostrando 11–20 de 25')).toBeInTheDocument()
    await u.click(screen.getByRole('button', { name: 'Próxima' }))
    expect(screen.getByText('Mostrando 21–25 de 25')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Próxima' })).toBeDisabled()
  })

  it('shows shimmer rows while loading', () => {
    const { container } = render(
      <DataTable columns={columns} rows={[]} getRowKey={(r) => r.id} loading />,
    )
    expect(container.querySelectorAll('.mk-skel').length).toBeGreaterThan(0)
  })
})
