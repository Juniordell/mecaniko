import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { ItemRow } from '@/components/os/ItemRow'
import type { ItemOS } from '@/lib/types'

const itemBase: ItemOS = {
  id: 'item-001',
  descricao: 'Troca de óleo motor',
  tipo: 'mao_obra',
  quantidade: '1',
  valor_unitario: '120.00',
  valor_total: '120.00',
  aprovado: null,
  garantia_meses: null,
}

describe('ItemRow', () => {
  const onEdit = vi.fn()
  const onDelete = vi.fn()

  beforeEach(() => {
    vi.resetAllMocks()
  })

  it('renders the item descricao', () => {
    render(<ItemRow item={itemBase} onEdit={onEdit} onDelete={onDelete} editable={true} />)
    expect(screen.getByText('Troca de óleo motor')).toBeInTheDocument()
  })

  it('renders the valor_total', () => {
    render(<ItemRow item={itemBase} onEdit={onEdit} onDelete={onDelete} editable={true} />)
    expect(screen.getByText('R$ 120,00')).toBeInTheDocument()
  })

  it('renders valor_total for a peca item', () => {
    const peca: ItemOS = {
      ...itemBase,
      id: 'item-002',
      descricao: 'Filtro de óleo',
      tipo: 'peca',
      valor_total: '45.90',
    }
    render(<ItemRow item={peca} onEdit={onEdit} onDelete={onDelete} editable={true} />)
    expect(screen.getByText('R$ 45,90')).toBeInTheDocument()
  })

  it('shows edit and delete buttons when editable is true', () => {
    render(<ItemRow item={itemBase} onEdit={onEdit} onDelete={onDelete} editable={true} />)
    expect(screen.getByRole('button', { name: /editar/i })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /excluir/i })).toBeInTheDocument()
  })

  it('calls onEdit with the item when edit button is clicked', async () => {
    render(<ItemRow item={itemBase} onEdit={onEdit} onDelete={onDelete} editable={true} />)
    await userEvent.click(screen.getByRole('button', { name: /editar/i }))
    expect(onEdit).toHaveBeenCalledOnce()
    expect(onEdit).toHaveBeenCalledWith(itemBase)
  })

  it('calls onDelete with the item id when delete button is clicked', async () => {
    render(<ItemRow item={itemBase} onEdit={onEdit} onDelete={onDelete} editable={true} />)
    await userEvent.click(screen.getByRole('button', { name: /excluir/i }))
    expect(onDelete).toHaveBeenCalledOnce()
    expect(onDelete).toHaveBeenCalledWith('item-001')
  })

  it('does not show edit button when editable is false', () => {
    render(<ItemRow item={itemBase} onEdit={onEdit} onDelete={onDelete} editable={false} />)
    expect(screen.queryByRole('button', { name: /editar/i })).not.toBeInTheDocument()
  })

  it('does not show delete button when editable is false', () => {
    render(<ItemRow item={itemBase} onEdit={onEdit} onDelete={onDelete} editable={false} />)
    expect(screen.queryByRole('button', { name: /excluir/i })).not.toBeInTheDocument()
  })

  it('does not call onEdit when editable is false', async () => {
    render(<ItemRow item={itemBase} onEdit={onEdit} onDelete={onDelete} editable={false} />)
    // No button to click — onEdit should never be called
    expect(onEdit).not.toHaveBeenCalled()
  })

  it('does not call onDelete when editable is false', async () => {
    render(<ItemRow item={itemBase} onEdit={onEdit} onDelete={onDelete} editable={false} />)
    expect(onDelete).not.toHaveBeenCalled()
  })
})
