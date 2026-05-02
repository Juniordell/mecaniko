import { render, screen } from '@testing-library/react'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { usePathname } from 'next/navigation'
import { BottomNav } from '@/components/layout/BottomNav'

vi.mock('next/navigation', () => ({
  usePathname: vi.fn(),
}))

const mockUsePathname = vi.mocked(usePathname)

describe('BottomNav', () => {
  beforeEach(() => {
    vi.resetAllMocks()
    mockUsePathname.mockReturnValue('/')
  })

  it('renders the OS nav link', () => {
    render(<BottomNav />)
    expect(screen.getByRole('link', { name: /OS/i })).toBeInTheDocument()
  })

  it('renders the Dashboard nav link', () => {
    render(<BottomNav />)
    expect(screen.getByRole('link', { name: /Dashboard/i })).toBeInTheDocument()
  })

  it('renders the Clientes nav link', () => {
    render(<BottomNav />)
    expect(screen.getByRole('link', { name: /Clientes/i })).toBeInTheDocument()
  })

  it('OS link has href /os', () => {
    render(<BottomNav />)
    expect(screen.getByRole('link', { name: /OS/i })).toHaveAttribute('href', '/os')
  })

  it('Dashboard link has href /dashboard', () => {
    render(<BottomNav />)
    expect(screen.getByRole('link', { name: /Dashboard/i })).toHaveAttribute('href', '/dashboard')
  })

  it('Clientes link has href /clientes', () => {
    render(<BottomNav />)
    expect(screen.getByRole('link', { name: /Clientes/i })).toHaveAttribute('href', '/clientes')
  })

  it('active link for /os has a visually distinct class', () => {
    mockUsePathname.mockReturnValue('/os')
    render(<BottomNav />)
    const osLink = screen.getByRole('link', { name: /OS/i })
    // The active link must carry the yellow highlight class
    expect(osLink).toHaveClass('text-yellow')
  })

  it('active link for /dashboard has a visually distinct class', () => {
    mockUsePathname.mockReturnValue('/dashboard')
    render(<BottomNav />)
    const dashLink = screen.getByRole('link', { name: /Dashboard/i })
    expect(dashLink).toHaveClass('text-yellow')
  })

  it('active link for /clientes has a visually distinct class', () => {
    mockUsePathname.mockReturnValue('/clientes')
    render(<BottomNav />)
    const clientesLink = screen.getByRole('link', { name: /Clientes/i })
    expect(clientesLink).toHaveClass('text-yellow')
  })

  it('inactive links do not have the active class when /os is active', () => {
    mockUsePathname.mockReturnValue('/os')
    render(<BottomNav />)
    const dashLink = screen.getByRole('link', { name: /Dashboard/i })
    const clientesLink = screen.getByRole('link', { name: /Clientes/i })
    expect(dashLink).not.toHaveClass('text-yellow')
    expect(clientesLink).not.toHaveClass('text-yellow')
  })
})
