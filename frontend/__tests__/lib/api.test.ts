import { describe, it, expect, vi, beforeEach } from 'vitest'
import {
  getOSList,
  getOS,
  addItem,
  updateItem,
  deleteItem,
  iniciarOS,
  concluirOS,
  pagarOS,
  getPixOS,
  getDashboard,
  getClientes,
  getClientesRetorno,
  getCliente,
  updateCliente,
} from '@/lib/api'

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function makeOkResponse(body: unknown, status = 200): Response {
  return {
    ok: true,
    status,
    json: () => Promise.resolve(body),
    text: () => Promise.resolve(''),
  } as unknown as Response
}

function makeErrorResponse(status = 500, detail = 'Internal Server Error'): Response {
  return {
    ok: false,
    status,
    json: () => Promise.resolve({}),
    text: () => Promise.resolve(detail),
  } as unknown as Response
}

// ---------------------------------------------------------------------------
// Setup
// ---------------------------------------------------------------------------

const BASE = 'http://localhost:8000'
const AUTH_HEADER = 'Bearer pilot-secret-key'

beforeEach(() => {
  vi.resetAllMocks()
  vi.stubGlobal('fetch', vi.fn())
  localStorage.setItem('mecaniko_api_key', 'pilot-secret-key')
})

// ---------------------------------------------------------------------------
// getOSList
// ---------------------------------------------------------------------------

describe('getOSList', () => {
  it('calls GET /api/os with Bearer header', async () => {
    vi.mocked(fetch).mockResolvedValue(makeOkResponse([]))
    await getOSList()
    expect(fetch).toHaveBeenCalledWith(`${BASE}/api/os`, expect.objectContaining({
      method: 'GET',
      headers: expect.objectContaining({ Authorization: AUTH_HEADER }),
    }))
  })

  it('returns an array', async () => {
    const list = [{ id: '1', numero: 'OS-001', status: 'rascunho' }]
    vi.mocked(fetch).mockResolvedValue(makeOkResponse(list))
    const result = await getOSList()
    expect(result).toEqual(list)
  })

  it('throws on non-ok response', async () => {
    vi.mocked(fetch).mockResolvedValue(makeErrorResponse(401, 'Unauthorized'))
    await expect(getOSList()).rejects.toThrow('401')
  })
})

// ---------------------------------------------------------------------------
// getOS
// ---------------------------------------------------------------------------

describe('getOS', () => {
  it('calls GET /api/os/{id} with Bearer header', async () => {
    vi.mocked(fetch).mockResolvedValue(makeOkResponse({ id: 'abc' }))
    await getOS('abc')
    expect(fetch).toHaveBeenCalledWith(`${BASE}/api/os/abc`, expect.objectContaining({
      method: 'GET',
      headers: expect.objectContaining({ Authorization: AUTH_HEADER }),
    }))
  })

  it('throws on non-ok response', async () => {
    vi.mocked(fetch).mockResolvedValue(makeErrorResponse(404, 'Not Found'))
    await expect(getOS('missing')).rejects.toThrow('404')
  })
})

// ---------------------------------------------------------------------------
// addItem
// ---------------------------------------------------------------------------

describe('addItem', () => {
  const body = { descricao: 'Óleo', tipo: 'peca' as const, quantidade: '1', valor_unitario: '50.00' }

  it('calls POST /api/os/{osId}/itens with JSON body', async () => {
    vi.mocked(fetch).mockResolvedValue(makeOkResponse({ id: 'item-1' }))
    await addItem('os-1', body)
    expect(fetch).toHaveBeenCalledWith(`${BASE}/api/os/os-1/itens`, expect.objectContaining({
      method: 'POST',
      headers: expect.objectContaining({
        Authorization: AUTH_HEADER,
        'Content-Type': 'application/json',
      }),
      body: JSON.stringify(body),
    }))
  })

  it('throws on non-ok response', async () => {
    vi.mocked(fetch).mockResolvedValue(makeErrorResponse(422, 'Unprocessable'))
    await expect(addItem('os-1', body)).rejects.toThrow('422')
  })
})

// ---------------------------------------------------------------------------
// updateItem
// ---------------------------------------------------------------------------

describe('updateItem', () => {
  const body = { descricao: 'Óleo atualizado', quantidade: '2', valor_unitario: '50.00' }

  it('calls PUT /api/os/{osId}/itens/{itemId} with JSON body', async () => {
    vi.mocked(fetch).mockResolvedValue(makeOkResponse({ id: 'item-1' }))
    await updateItem('os-1', 'item-1', body)
    expect(fetch).toHaveBeenCalledWith(`${BASE}/api/os/os-1/itens/item-1`, expect.objectContaining({
      method: 'PUT',
      headers: expect.objectContaining({
        Authorization: AUTH_HEADER,
        'Content-Type': 'application/json',
      }),
      body: JSON.stringify(body),
    }))
  })

  it('throws on non-ok response', async () => {
    vi.mocked(fetch).mockResolvedValue(makeErrorResponse(404, 'Not Found'))
    await expect(updateItem('os-1', 'item-x', body)).rejects.toThrow('404')
  })
})

// ---------------------------------------------------------------------------
// deleteItem
// ---------------------------------------------------------------------------

describe('deleteItem', () => {
  it('calls DELETE /api/os/{osId}/itens/{itemId}', async () => {
    vi.mocked(fetch).mockResolvedValue({ ok: true, status: 204, json: vi.fn(), text: vi.fn() } as unknown as Response)
    await deleteItem('os-1', 'item-1')
    expect(fetch).toHaveBeenCalledWith(`${BASE}/api/os/os-1/itens/item-1`, expect.objectContaining({
      method: 'DELETE',
      headers: expect.objectContaining({ Authorization: AUTH_HEADER }),
    }))
  })

  it('resolves void on 204', async () => {
    vi.mocked(fetch).mockResolvedValue({ ok: true, status: 204, json: vi.fn(), text: vi.fn() } as unknown as Response)
    const result = await deleteItem('os-1', 'item-1')
    expect(result).toBeUndefined()
  })

  it('throws on non-ok response', async () => {
    vi.mocked(fetch).mockResolvedValue(makeErrorResponse(404, 'Not Found'))
    await expect(deleteItem('os-1', 'item-x')).rejects.toThrow('404')
  })
})

// ---------------------------------------------------------------------------
// iniciarOS
// ---------------------------------------------------------------------------

describe('iniciarOS', () => {
  it('calls POST /api/os/{osId}/iniciar with Bearer header', async () => {
    vi.mocked(fetch).mockResolvedValue(makeOkResponse({ status: 'em_andamento' }))
    await iniciarOS('os-1')
    expect(fetch).toHaveBeenCalledWith(`${BASE}/api/os/os-1/iniciar`, expect.objectContaining({
      method: 'POST',
      headers: expect.objectContaining({ Authorization: AUTH_HEADER }),
    }))
  })

  it('throws on non-ok response', async () => {
    vi.mocked(fetch).mockResolvedValue(makeErrorResponse(409, 'Conflict'))
    await expect(iniciarOS('os-1')).rejects.toThrow('409')
  })
})

// ---------------------------------------------------------------------------
// concluirOS
// ---------------------------------------------------------------------------

describe('concluirOS', () => {
  it('calls POST /api/os/{osId}/concluir with Bearer header', async () => {
    vi.mocked(fetch).mockResolvedValue(makeOkResponse({ status: 'concluida' }))
    await concluirOS('os-1')
    expect(fetch).toHaveBeenCalledWith(`${BASE}/api/os/os-1/concluir`, expect.objectContaining({
      method: 'POST',
      headers: expect.objectContaining({ Authorization: AUTH_HEADER }),
    }))
  })

  it('throws on non-ok response', async () => {
    vi.mocked(fetch).mockResolvedValue(makeErrorResponse(409, 'Conflict'))
    await expect(concluirOS('os-1')).rejects.toThrow('409')
  })
})

// ---------------------------------------------------------------------------
// pagarOS
// ---------------------------------------------------------------------------

describe('pagarOS', () => {
  it('calls POST /api/os/{osId}/pagar with Bearer header', async () => {
    vi.mocked(fetch).mockResolvedValue(makeOkResponse({ status: 'pago' }))
    await pagarOS('os-1')
    expect(fetch).toHaveBeenCalledWith(`${BASE}/api/os/os-1/pagar`, expect.objectContaining({
      method: 'POST',
      headers: expect.objectContaining({ Authorization: AUTH_HEADER }),
    }))
  })

  it('throws on non-ok response', async () => {
    vi.mocked(fetch).mockResolvedValue(makeErrorResponse(409, 'Conflict'))
    await expect(pagarOS('os-1')).rejects.toThrow('409')
  })
})

// ---------------------------------------------------------------------------
// getPixOS
// ---------------------------------------------------------------------------

describe('getPixOS', () => {
  it('calls GET /api/os/{osId}/pix with Bearer header', async () => {
    const pixData = {
      pix_copia_cola: 'code',
      qr_image_base64: 'base64==',
      valor: 'R$ 100,00',
      os_numero: 'OS-001',
    }
    vi.mocked(fetch).mockResolvedValue(makeOkResponse(pixData))
    await getPixOS('os-1')
    expect(fetch).toHaveBeenCalledWith(`${BASE}/api/os/os-1/pix`, expect.objectContaining({
      method: 'GET',
      headers: expect.objectContaining({ Authorization: AUTH_HEADER }),
    }))
  })

  it('throws on non-ok response', async () => {
    vi.mocked(fetch).mockResolvedValue(makeErrorResponse(404, 'Not Found'))
    await expect(getPixOS('os-x')).rejects.toThrow('404')
  })
})

// ---------------------------------------------------------------------------
// getDashboard
// ---------------------------------------------------------------------------

describe('getDashboard', () => {
  it('calls GET /api/dashboard with Bearer header', async () => {
    vi.mocked(fetch).mockResolvedValue(makeOkResponse({ receita_mes: 'R$ 0,00' }))
    await getDashboard()
    expect(fetch).toHaveBeenCalledWith(`${BASE}/api/dashboard`, expect.objectContaining({
      method: 'GET',
      headers: expect.objectContaining({ Authorization: AUTH_HEADER }),
    }))
  })

  it('throws on non-ok response', async () => {
    vi.mocked(fetch).mockResolvedValue(makeErrorResponse(500, 'Error'))
    await expect(getDashboard()).rejects.toThrow('500')
  })
})

// ---------------------------------------------------------------------------
// getClientes
// ---------------------------------------------------------------------------

describe('getClientes', () => {
  it('calls GET /api/clientes with Bearer header', async () => {
    vi.mocked(fetch).mockResolvedValue(makeOkResponse([]))
    await getClientes()
    expect(fetch).toHaveBeenCalledWith(`${BASE}/api/clientes`, expect.objectContaining({
      method: 'GET',
      headers: expect.objectContaining({ Authorization: AUTH_HEADER }),
    }))
  })

  it('returns an array', async () => {
    const clientes = [{ id: 'c1', nome: 'João' }]
    vi.mocked(fetch).mockResolvedValue(makeOkResponse(clientes))
    const result = await getClientes()
    expect(result).toEqual(clientes)
  })

  it('throws on non-ok response', async () => {
    vi.mocked(fetch).mockResolvedValue(makeErrorResponse(401, 'Unauthorized'))
    await expect(getClientes()).rejects.toThrow('401')
  })
})

// ---------------------------------------------------------------------------
// getClientesRetorno
// ---------------------------------------------------------------------------

describe('getClientesRetorno', () => {
  it('calls GET /api/clientes/retorno with Bearer header', async () => {
    vi.mocked(fetch).mockResolvedValue(makeOkResponse([]))
    await getClientesRetorno()
    expect(fetch).toHaveBeenCalledWith(`${BASE}/api/clientes/retorno`, expect.objectContaining({
      method: 'GET',
      headers: expect.objectContaining({ Authorization: AUTH_HEADER }),
    }))
  })

  it('throws on non-ok response', async () => {
    vi.mocked(fetch).mockResolvedValue(makeErrorResponse(500, 'Error'))
    await expect(getClientesRetorno()).rejects.toThrow('500')
  })
})

// ---------------------------------------------------------------------------
// getCliente
// ---------------------------------------------------------------------------

describe('getCliente', () => {
  it('calls GET /api/clientes/{id} with Bearer header', async () => {
    vi.mocked(fetch).mockResolvedValue(makeOkResponse({ id: 'c1', nome: 'João' }))
    await getCliente('c1')
    expect(fetch).toHaveBeenCalledWith(`${BASE}/api/clientes/c1`, expect.objectContaining({
      method: 'GET',
      headers: expect.objectContaining({ Authorization: AUTH_HEADER }),
    }))
  })

  it('throws on non-ok response', async () => {
    vi.mocked(fetch).mockResolvedValue(makeErrorResponse(404, 'Not Found'))
    await expect(getCliente('missing')).rejects.toThrow('404')
  })
})

// ---------------------------------------------------------------------------
// updateCliente
// ---------------------------------------------------------------------------

describe('updateCliente', () => {
  const body = { nome: 'João Atualizado', telefone: '(51) 98888-0000' }

  it('calls PUT /api/clientes/{id} with JSON body', async () => {
    vi.mocked(fetch).mockResolvedValue(makeOkResponse({ id: 'c1' }))
    await updateCliente('c1', body)
    expect(fetch).toHaveBeenCalledWith(`${BASE}/api/clientes/c1`, expect.objectContaining({
      method: 'PUT',
      headers: expect.objectContaining({
        Authorization: AUTH_HEADER,
        'Content-Type': 'application/json',
      }),
      body: JSON.stringify(body),
    }))
  })

  it('throws on non-ok response', async () => {
    vi.mocked(fetch).mockResolvedValue(makeErrorResponse(422, 'Unprocessable'))
    await expect(updateCliente('c1', body)).rejects.toThrow('422')
  })
})
