import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { AprovacaoView } from '@/components/aprovacao/AprovacaoView'
import type { AprovacaoView as AprovacaoData } from '@/lib/types'
import * as api from '@/lib/api'

vi.mock('@/lib/api', () => ({
  submitAprovacao: vi.fn(),
}))

const baseData: AprovacaoData = {
  os_id: 'os-1',
  numero: 'OS-0001',
  status: 'aguardando_aprovacao',
  descricao: null,
  tipo_servico: null,
  total: '150.00',
  expira_em: null,
  oficina_nome: 'Oficina do Zé',
  oficina_logo_url: null,
  itens: [
    { id: 'i1', descricao: 'Troca de óleo', tipo: 'mao_obra', quantidade: '1', valor_unitario: '150.00', valor_total: '150.00', garantia_meses: null } as never,
  ],
}

describe('AprovacaoView — consent flow', () => {
  beforeEach(() => vi.clearAllMocks())

  it('leads with the workshop name (white-label)', () => {
    render(<AprovacaoView token="t" data={baseData} />)
    expect(screen.getByText('Oficina do Zé')).toBeInTheDocument()
  })

  it('requires both a signature and consent before approving', async () => {
    const user = userEvent.setup()
    vi.mocked(api.submitAprovacao).mockResolvedValue({
      status: 'aprovada', total_aprovado: '150.00', aprovado_em: '2026-08-01T12:00:00Z',
    })
    render(<AprovacaoView token="t" data={baseData} />)

    const approve = screen.getByRole('button', { name: /aprovar orçamento/i })
    expect(approve).toBeDisabled()

    await user.type(screen.getByLabelText(/nome completo/i), 'Maria da Silva')
    expect(approve).toBeDisabled() // still needs consent

    await user.click(screen.getByRole('checkbox', { name: /li e concordo/i }))
    expect(approve).toBeEnabled()

    await user.click(approve)
    await waitFor(() =>
      expect(api.submitAprovacao).toHaveBeenCalledWith('t', {
        itens_aprovados: ['i1'],
        assinatura_digital: 'Maria da Silva',
      }),
    )
    expect(await screen.findByText(/orçamento aprovado/i)).toBeInTheDocument()
  })

  it('shows a read-only summary when already approved', () => {
    render(<AprovacaoView token="t" data={{ ...baseData, status: 'pago' }} />)
    expect(screen.getByText(/já aprovado/i)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /aprovar orçamento/i })).not.toBeInTheDocument()
  })
})
