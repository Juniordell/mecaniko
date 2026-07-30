import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { Tabs, TabPanel } from '@/components/primitives/Tabs'
import { Drawer } from '@/components/primitives/Drawer'
import { Tag } from '@/components/primitives/Tag'
import { Callout } from '@/components/primitives/Callout'

function TabsHarness() {
  const [tab, setTab] = useState<'abertos' | 'historico'>('abertos')
  return (
    <Tabs
      aria-label="Filtrar pedidos"
      value={tab}
      onChange={setTab}
      items={[
        { value: 'abertos', label: 'Abertos', count: 3 },
        { value: 'historico', label: 'Histórico', count: 12 },
      ]}
    >
      <TabPanel value="abertos">painel abertos</TabPanel>
      <TabPanel value="historico">painel histórico</TabPanel>
    </Tabs>
  )
}

describe('Tabs', () => {
  it('renders WAI-ARIA tablist with roving tabindex and counts', () => {
    render(<TabsHarness />)
    const tablist = screen.getByRole('tablist', { name: 'Filtrar pedidos' })
    expect(tablist).toBeInTheDocument()
    const [abertos, historico] = screen.getAllByRole('tab')
    expect(abertos).toHaveAttribute('aria-selected', 'true')
    expect(abertos).toHaveAttribute('tabindex', '0')
    expect(historico).toHaveAttribute('aria-selected', 'false')
    expect(historico).toHaveAttribute('tabindex', '-1')
    expect(abertos).toHaveTextContent('3')
    expect(historico).toHaveTextContent('12')
    expect(screen.getByRole('tabpanel')).toHaveTextContent('painel abertos')
  })

  it('moves selection with arrow keys (automatic activation)', async () => {
    const user = userEvent.setup()
    render(<TabsHarness />)
    screen.getAllByRole('tab')[0].focus()
    await user.keyboard('{ArrowRight}')
    expect(screen.getByRole('tab', { name: /Histórico/ })).toHaveAttribute(
      'aria-selected',
      'true',
    )
    expect(screen.getByRole('tabpanel')).toHaveTextContent('painel histórico')
    await user.keyboard('{ArrowLeft}')
    expect(screen.getByRole('tabpanel')).toHaveTextContent('painel abertos')
  })

  it('activates on click', async () => {
    const user = userEvent.setup()
    render(<TabsHarness />)
    await user.click(screen.getByRole('tab', { name: /Histórico/ }))
    expect(screen.getByRole('tabpanel')).toHaveTextContent('painel histórico')
  })
})

describe('Drawer', () => {
  it('labels the dialog, traps initial focus, and closes on Escape', async () => {
    const user = userEvent.setup()
    const onClose = vi.fn()
    render(
      <Drawer open onClose={onClose} eyebrow="OS #1042" title="Detalhes">
        <button type="button">Ação interna</button>
      </Drawer>,
    )
    const dialog = screen.getByRole('dialog', { name: 'Detalhes' })
    expect(dialog).toHaveAttribute('aria-modal', 'true')
    // initial focus lands inside the panel
    expect(dialog.contains(document.activeElement)).toBe(true)
    await user.keyboard('{Escape}')
    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it('restores focus to the trigger on close', async () => {
    function Harness() {
      const [open, setOpen] = useState(false)
      return (
        <>
          <button type="button" onClick={() => setOpen(true)}>
            Abrir
          </button>
          <Drawer open={open} onClose={() => setOpen(false)} title="Painel">
            <button type="button" onClick={() => setOpen(false)}>
              Fechar por dentro
            </button>
          </Drawer>
        </>
      )
    }
    const user = userEvent.setup()
    render(<Harness />)
    const trigger = screen.getByRole('button', { name: 'Abrir' })
    await user.click(trigger)
    await user.click(screen.getByRole('button', { name: 'Fechar por dentro' }))
    expect(document.activeElement).toBe(trigger)
  })

  it('renders nothing while closed', () => {
    render(
      <Drawer open={false} onClose={() => {}} title="Oculto">
        conteúdo
      </Drawer>,
    )
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })
})

describe('Tag', () => {
  it('maps tones to the .tag-- classes with neutral default', () => {
    const { rerender } = render(<Tag>Padrão</Tag>)
    expect(screen.getByText('Padrão')).toHaveClass('tag', 'tag--mute')
    rerender(<Tag tone="danger">Vencido</Tag>)
    expect(screen.getByText('Vencido')).toHaveClass('tag--red')
    rerender(<Tag tone="warn">Pendente</Tag>)
    expect(screen.getByText('Pendente')).toHaveClass('tag--amber')
  })
})

describe('Callout', () => {
  it('is static by default and announced when live', () => {
    const { rerender } = render(
      <Callout tone="info" title="Nota fiscal">
        Configuração pendente.
      </Callout>,
    )
    expect(screen.queryByRole('status')).not.toBeInTheDocument()
    expect(screen.getByText('Nota fiscal')).toBeInTheDocument()

    rerender(
      <Callout tone="danger" live>
        Falha ao emitir.
      </Callout>,
    )
    expect(screen.getByRole('alert')).toHaveTextContent('Falha ao emitir.')
  })
})
