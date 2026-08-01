import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import LoginPage from '@/app/login/page'
import { loginOficina } from '@/lib/api'
import { useRouter } from 'next/navigation'

vi.mock('@/lib/api', () => ({ loginOficina: vi.fn() }))
vi.mock('next/navigation', () => ({ useRouter: vi.fn() }))

describe('LoginPage', () => {
  let mockPush: ReturnType<typeof vi.fn>

  beforeEach(() => {
    vi.resetAllMocks()
    mockPush = vi.fn()
    vi.mocked(useRouter).mockReturnValue({ push: mockPush, replace: vi.fn() } as any)
  })

  it('renders_email_senha_and_submit_button', () => {
    render(<LoginPage />)

    expect(screen.getByRole('textbox', { name: /email/i })).toBeInTheDocument()
    expect(screen.getByLabelText('Senha')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /entrar/i })).toBeInTheDocument()
  })

  it('submit_calls_loginOficina_with_credentials', async () => {
    vi.mocked(loginOficina).mockResolvedValue({
      api_key: 'key-abc',
      oficina_id: 'uuid',
      nome: 'Tork',
    })

    render(<LoginPage />)

    await userEvent.type(screen.getByRole('textbox', { name: /email/i }), 'test@test.com')
    await userEvent.type(screen.getByLabelText('Senha'), 'senha123')
    await userEvent.click(screen.getByRole('button', { name: /entrar/i }))

    await waitFor(() => {
      expect(loginOficina).toHaveBeenCalledOnce()
      expect(loginOficina).toHaveBeenCalledWith('test@test.com', 'senha123')
    })
  })

  it('on_success_stores_api_key_in_localStorage', async () => {
    vi.mocked(loginOficina).mockResolvedValue({
      api_key: 'key-abc',
      oficina_id: 'uuid',
      nome: 'Tork',
    })
    const setItemSpy = vi.spyOn(Storage.prototype, 'setItem')

    render(<LoginPage />)

    await userEvent.type(screen.getByRole('textbox', { name: /email/i }), 'test@test.com')
    await userEvent.type(screen.getByLabelText('Senha'), 'senha123')
    await userEvent.click(screen.getByRole('button', { name: /entrar/i }))

    await waitFor(() => {
      expect(setItemSpy).toHaveBeenCalledWith('mecaniko_api_key', 'key-abc')
    })
  })

  it('on_success_redirects_to_os', async () => {
    vi.mocked(loginOficina).mockResolvedValue({
      api_key: 'key-abc',
      oficina_id: 'uuid',
      nome: 'Tork',
    })

    render(<LoginPage />)

    await userEvent.type(screen.getByRole('textbox', { name: /email/i }), 'test@test.com')
    await userEvent.type(screen.getByLabelText('Senha'), 'senha123')
    await userEvent.click(screen.getByRole('button', { name: /entrar/i }))

    await waitFor(() => {
      expect(mockPush).toHaveBeenCalledWith('/os')
    })
  })

  it('on_error_shows_error_message', async () => {
    vi.mocked(loginOficina).mockRejectedValue({ status: 401 })

    render(<LoginPage />)

    await userEvent.type(screen.getByRole('textbox', { name: /email/i }), 'test@test.com')
    await userEvent.type(screen.getByLabelText('Senha'), 'senha123')
    await userEvent.click(screen.getByRole('button', { name: /entrar/i }))

    await waitFor(() => {
      expect(screen.getByText(/email ou senha incorretos/i)).toBeInTheDocument()
    })
  })

  it('on_server_error_shows_distinct_message', async () => {
    vi.mocked(loginOficina).mockRejectedValue({ status: 500 })

    render(<LoginPage />)

    await userEvent.type(screen.getByRole('textbox', { name: /email/i }), 'test@test.com')
    await userEvent.type(screen.getByLabelText('Senha'), 'senha123')
    await userEvent.click(screen.getByRole('button', { name: /entrar/i }))

    await waitFor(() => {
      // Not the credentials message — a server/connection error instead.
      expect(screen.getByText(/não foi possível entrar/i)).toBeInTheDocument()
    })
    expect(screen.queryByText(/email ou senha incorretos/i)).not.toBeInTheDocument()
  })

  it('button_shows_loading_text_while_pending', async () => {
    let resolveLogin!: (value: { api_key: string; oficina_id: string; nome: string }) => void
    const loginPromise = new Promise<{ api_key: string; oficina_id: string; nome: string }>(
      (resolve) => {
        resolveLogin = resolve
      },
    )
    vi.mocked(loginOficina).mockReturnValue(loginPromise)

    render(<LoginPage />)

    await userEvent.type(screen.getByRole('textbox', { name: /email/i }), 'test@test.com')
    await userEvent.type(screen.getByLabelText('Senha'), 'senha123')
    await userEvent.click(screen.getByRole('button', { name: /entrar/i }))

    // Button must show loading text before promise resolves
    expect(screen.getByRole('button', { name: /entrando/i })).toBeInTheDocument()

    resolveLogin({ api_key: 'key-abc', oficina_id: 'uuid', nome: 'Tork' })
  })
})
