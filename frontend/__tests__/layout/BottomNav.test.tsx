import { render, screen } from '@testing-library/react'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { usePathname } from 'next/navigation'
import { useMe } from '@/lib/cache'
import { BottomNav } from '@/components/layout/BottomNav'

vi.mock('next/navigation', () => ({
  usePathname: vi.fn(),
}))
vi.mock('@/lib/cache', () => ({
  useMe: vi.fn(),
}))

const mockUsePathname = vi.mocked(usePathname)
const mockUseMe = vi.mocked(useMe)

const meWithRole = (role: string) =>
  ({ data: { user_role: role } }) as unknown as ReturnType<typeof useMe>

describe('BottomNav', () => {
  beforeEach(() => {
    vi.resetAllMocks()
    mockUsePathname.mockReturnValue('/')
    mockUseMe.mockReturnValue(meWithRole('admin'))
  })

  it('renders the admin tab set plus the Nova OS FAB', () => {
    render(<BottomNav />)
    for (const name of ['Ordens', 'Agenda', 'Caixa', 'Dashboard', 'Configurações']) {
      expect(screen.getByRole('link', { name })).toBeInTheDocument()
    }
    expect(screen.getByRole('link', { name: 'Nova OS' })).toHaveAttribute(
      'href',
      '/os/novo',
    )
  })

  it('tab hrefs point at their sections', () => {
    render(<BottomNav />)
    expect(screen.getByRole('link', { name: 'Ordens' })).toHaveAttribute('href', '/os')
    expect(screen.getByRole('link', { name: 'Dashboard' })).toHaveAttribute(
      'href',
      '/dashboard',
    )
  })

  it('marks the active tab with aria-current and distinct label color', () => {
    mockUsePathname.mockReturnValue('/os')
    render(<BottomNav />)
    const active = screen.getByRole('link', { name: 'Ordens' })
    expect(active).toHaveAttribute('aria-current', 'page')
    expect(active.querySelector('span:last-child')).toHaveClass('text-ink-12')
    const inactive = screen.getByRole('link', { name: 'Dashboard' })
    expect(inactive).not.toHaveAttribute('aria-current')
    expect(inactive.querySelector('span:last-child')).toHaveClass('text-ink-7')
  })

  it('mecanico role sees only the field tabs', () => {
    mockUseMe.mockReturnValue(meWithRole('mecanico'))
    render(<BottomNav />)
    expect(screen.getByRole('link', { name: 'Ordens' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Pedidos' })).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Caixa' })).not.toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Dashboard' })).not.toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Configurações' })).not.toBeInTheDocument()
  })

  it('recepcao role gets the Clientes tab', () => {
    mockUseMe.mockReturnValue(meWithRole('recepcao'))
    render(<BottomNav />)
    expect(screen.getByRole('link', { name: 'Clientes' })).toHaveAttribute(
      'href',
      '/clientes',
    )
  })
})
