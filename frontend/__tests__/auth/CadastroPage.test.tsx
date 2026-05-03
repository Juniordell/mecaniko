import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import CadastroPage from '@/app/cadastro/page'
import { signupOficina } from '@/lib/api'
import { useRouter } from 'next/navigation'

vi.mock('@/lib/api', () => ({ signupOficina: vi.fn() }))
vi.mock('next/navigation', () => ({ useRouter: vi.fn() }))

describe('CadastroPage', () => {
  let mockPush: ReturnType<typeof vi.fn>

  beforeEach(() => {
    vi.resetAllMocks()
    mockPush = vi.fn()
    vi.mocked(useRouter).mockReturnValue({ push: mockPush, replace: vi.fn() } as any)
  })

  it('renders_nome_email_senha_and_submit_button', () => {
    render(<CadastroPage />)

    expect(screen.getByLabelText(/nome/i)).toBeInTheDocument()
    expect(screen.getByRole('textbox', { name: /email/i })).toBeInTheDocument()
    expect(screen.getByLabelText(/senha/i)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /criar conta/i })).toBeInTheDocument()
  })

  it('submit_calls_signupOficina_with_all_fields', async () => {
    vi.mocked(signupOficina).mockResolvedValue({
      api_key: 'key-xyz',
      oficina_id: 'uuid-2',
      nome: 'Tork Auto',
    })

    render(<CadastroPage />)

    await userEvent.type(screen.getByLabelText(/nome/i), 'Tork Auto')
    await userEvent.type(screen.getByRole('textbox', { name: /email/i }), 'tork@test.com')
    await userEvent.type(screen.getByLabelText(/senha/i), 'senha123')
    await userEvent.click(screen.getByRole('button', { name: /criar conta/i }))

    await waitFor(() => {
      expect(signupOficina).toHaveBeenCalledOnce()
      expect(signupOficina).toHaveBeenCalledWith('Tork Auto', 'tork@test.com', 'senha123')
    })
  })

  it('on_success_stores_api_key_in_localStorage', async () => {
    vi.mocked(signupOficina).mockResolvedValue({
      api_key: 'key-xyz',
      oficina_id: 'uuid-2',
      nome: 'Tork Auto',
    })
    const setItemSpy = vi.spyOn(Storage.prototype, 'setItem')

    render(<CadastroPage />)

    await userEvent.type(screen.getByLabelText(/nome/i), 'Tork Auto')
    await userEvent.type(screen.getByRole('textbox', { name: /email/i }), 'tork@test.com')
    await userEvent.type(screen.getByLabelText(/senha/i), 'senha123')
    await userEvent.click(screen.getByRole('button', { name: /criar conta/i }))

    await waitFor(() => {
      expect(setItemSpy).toHaveBeenCalledWith('mecaniko_api_key', 'key-xyz')
    })
  })

  it('on_success_redirects_to_os', async () => {
    vi.mocked(signupOficina).mockResolvedValue({
      api_key: 'key-xyz',
      oficina_id: 'uuid-2',
      nome: 'Tork Auto',
    })

    render(<CadastroPage />)

    await userEvent.type(screen.getByLabelText(/nome/i), 'Tork Auto')
    await userEvent.type(screen.getByRole('textbox', { name: /email/i }), 'tork@test.com')
    await userEvent.type(screen.getByLabelText(/senha/i), 'senha123')
    await userEvent.click(screen.getByRole('button', { name: /criar conta/i }))

    await waitFor(() => {
      expect(mockPush).toHaveBeenCalledWith('/os')
    })
  })

  it('on_409_shows_email_conflict_message', async () => {
    vi.mocked(signupOficina).mockRejectedValue(new Error('409: Conflict'))

    render(<CadastroPage />)

    await userEvent.type(screen.getByLabelText(/nome/i), 'Tork Auto')
    await userEvent.type(screen.getByRole('textbox', { name: /email/i }), 'tork@test.com')
    await userEvent.type(screen.getByLabelText(/senha/i), 'senha123')
    await userEvent.click(screen.getByRole('button', { name: /criar conta/i }))

    await waitFor(() => {
      expect(screen.getByText(/email já cadastrado/i)).toBeInTheDocument()
    })
  })

  it('button_shows_loading_text_while_pending', async () => {
    let resolveSignup!: (value: { api_key: string; oficina_id: string; nome: string }) => void
    const signupPromise = new Promise<{ api_key: string; oficina_id: string; nome: string }>(
      (resolve) => {
        resolveSignup = resolve
      },
    )
    vi.mocked(signupOficina).mockReturnValue(signupPromise)

    render(<CadastroPage />)

    await userEvent.type(screen.getByLabelText(/nome/i), 'Tork Auto')
    await userEvent.type(screen.getByRole('textbox', { name: /email/i }), 'tork@test.com')
    await userEvent.type(screen.getByLabelText(/senha/i), 'senha123')
    await userEvent.click(screen.getByRole('button', { name: /criar conta/i }))

    // Button must show loading text before promise resolves
    expect(screen.getByRole('button', { name: /criando conta/i })).toBeInTheDocument()

    resolveSignup({ api_key: 'key-xyz', oficina_id: 'uuid-2', nome: 'Tork Auto' })
  })
})
