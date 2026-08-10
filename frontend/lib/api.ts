const API_URL = (process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:8000').replace(/\/$/, '')

export function photoUrl(path: string | null | undefined): string {
  if (!path) return ''
  if (path.startsWith('http://') || path.startsWith('https://')) return path
  if (path.startsWith('/')) return `${API_URL}${path}`
  return `${API_URL}/uploads/${path}`
}

const _auth = () => {
  // Auth is per-user and browser-only: the key lives in localStorage after
  // login. There is no server-side authenticated context, so SSR sends an
  // empty credential (the backend answers 401, which is correct). Never bake
  // a shared key into the bundle via NEXT_PUBLIC_* — it would be readable by
  // anyone who opens the JS.
  const key =
    typeof window !== 'undefined'
      ? localStorage.getItem('mecaniko_api_key') ?? ''
      : ''
  const headers: Record<string, string> = { Authorization: `Bearer ${key}` }
  if (typeof window !== 'undefined') {
    const active = localStorage.getItem('mecaniko_active_oficina')
    if (active) headers['X-Oficina-Id'] = active
  }
  return headers
}

export function setActiveOficina(oficinaId: string | null): void {
  if (typeof window === 'undefined') return
  if (oficinaId) localStorage.setItem('mecaniko_active_oficina', oficinaId)
  else localStorage.removeItem('mecaniko_active_oficina')
}

async function _json<T>(resp: Response): Promise<T> {
  if (!resp.ok) {
    const detail = await resp.text()
    throw new Error(`${resp.status}: ${detail}`)
  }
  return resp.json() as Promise<T>
}

export async function criarOS(body: {
  telefone_cliente: string
  placa: string
  marca: string
  modelo: string
  ano: number
  cor?: string
  quilometragem?: number
  nome_cliente?: string
  descricao?: string
}): Promise<{ id: string; numero: string; status: string }> {
  const resp = await fetch(`${API_URL}/api/os`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ..._auth() },
    body: JSON.stringify(body),
  })
  return _json(resp)
}

export async function uploadFoto(
  osId: string,
  file: File,
): Promise<{ foto_url: string; total_fotos: number }> {
  const form = new FormData()
  form.append('file', file)
  const resp = await fetch(`${API_URL}/api/os/${osId}/fotos`, {
    method: 'POST',
    headers: _auth(),
    body: form,
  })
  return _json(resp)
}

export async function deleteFoto(
  osId: string,
  fotoUrl: string,
): Promise<{ total_fotos: number }> {
  const resp = await fetch(
    `${API_URL}/api/os/${osId}/fotos?foto_url=${encodeURIComponent(fotoUrl)}`,
    { method: 'DELETE', headers: _auth() },
  )
  return _json(resp)
}

export async function uploadVoz(
  osId: string,
  file: File,
): Promise<{ status: string }> {
  const form = new FormData()
  form.append('file', file)
  const resp = await fetch(`${API_URL}/api/os/${osId}/voz`, {
    method: 'POST',
    headers: _auth(),
    body: form,
  })
  return _json(resp)
}

export async function enviarAprovacao(
  osId: string,
): Promise<{ token: string; link: string; expira_em: string }> {
  const resp = await fetch(`${API_URL}/api/os/${osId}/enviar-aprovacao`, {
    method: 'POST',
    headers: _auth(),
  })
  return _json(resp)
}

export async function getAprovacao(token: string): Promise<import('./types').AprovacaoView> {
  const resp = await fetch(`${API_URL}/api/aprovacao/${token}`)
  return _json(resp)
}

export async function submitAprovacao(
  token: string,
  body: { itens_aprovados: string[]; assinatura_digital: string },
): Promise<{ status: string; total_aprovado: string; aprovado_em: string }> {
  const resp = await fetch(`${API_URL}/api/aprovacao/${token}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  return _json(resp)
}

export async function getOSList(): Promise<import('./types').OrdemServico[]> {
  const resp = await fetch(`${API_URL}/api/os`, {
    method: 'GET',
    headers: { ..._auth() },
  })
  return _json(resp)
}

export async function getOS(id: string): Promise<import('./types').OrdemServico> {
  const resp = await fetch(`${API_URL}/api/os/${id}`, {
    method: 'GET',
    headers: { ..._auth() },
  })
  return _json(resp)
}

export async function addItem(
  osId: string,
  body: Record<string, unknown>,
): Promise<import('./types').ItemOS> {
  const resp = await fetch(`${API_URL}/api/os/${osId}/itens`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ..._auth() },
    body: JSON.stringify(body),
  })
  return _json(resp)
}

export async function updateItem(
  osId: string,
  itemId: string,
  body: Record<string, unknown>,
): Promise<import('./types').ItemOS> {
  const resp = await fetch(`${API_URL}/api/os/${osId}/itens/${itemId}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', ..._auth() },
    body: JSON.stringify(body),
  })
  return _json(resp)
}

export async function deleteItem(osId: string, itemId: string): Promise<void> {
  const resp = await fetch(`${API_URL}/api/os/${osId}/itens/${itemId}`, {
    method: 'DELETE',
    headers: { ..._auth() },
  })
  if (!resp.ok) {
    const detail = await resp.text()
    throw new Error(`${resp.status}: ${detail}`)
  }
}

export async function iniciarOS(osId: string): Promise<{ status: string }> {
  const resp = await fetch(`${API_URL}/api/os/${osId}/iniciar`, {
    method: 'POST',
    headers: { ..._auth() },
  })
  return _json(resp)
}

export async function concluirOS(osId: string): Promise<{ status: string }> {
  const resp = await fetch(`${API_URL}/api/os/${osId}/concluir`, {
    method: 'POST',
    headers: { ..._auth() },
  })
  return _json(resp)
}

export async function pagarOS(osId: string): Promise<{ status: string; nfse_numero: string | null }> {
  const resp = await fetch(`${API_URL}/api/os/${osId}/pagar`, {
    method: 'POST',
    headers: { ..._auth() },
  })
  return _json(resp)
}

export async function cancelarOS(osId: string): Promise<{ status: string; os_id: string }> {
  const resp = await fetch(`${API_URL}/api/os/${osId}/cancelar`, {
    method: 'POST',
    headers: { ..._auth() },
  })
  return _json(resp)
}

export async function atualizarDesconto(
  osId: string,
  desconto: number,
): Promise<{ desconto: string; total: string }> {
  const resp = await fetch(`${API_URL}/api/os/${osId}/desconto`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', ..._auth() },
    body: JSON.stringify({ desconto: desconto.toFixed(2) }),
  })
  return _json(resp)
}

export async function downloadOrcamentoPdf(osId: string, numero: string): Promise<void> {
  const resp = await fetch(`${API_URL}/api/os/${osId}/orcamento.pdf`, {
    headers: { ..._auth() },
  })
  if (!resp.ok) throw new Error(`${resp.status}: ${await resp.text()}`)
  const blob = await resp.blob()
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `orcamento-${numero}.pdf`
  document.body.appendChild(a)
  a.click()
  a.remove()
  URL.revokeObjectURL(url)
}

export async function downloadReciboPdf(osId: string, numero: string): Promise<void> {
  const resp = await fetch(`${API_URL}/api/os/${osId}/recibo.pdf`, {
    headers: { ..._auth() },
  })
  if (!resp.ok) throw new Error(`${resp.status}: ${await resp.text()}`)
  const blob = await resp.blob()
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `recibo-${numero}.pdf`
  document.body.appendChild(a)
  a.click()
  a.remove()
  URL.revokeObjectURL(url)
}

export async function getPixOS(osId: string): Promise<import('./types').PixResponse> {
  const resp = await fetch(`${API_URL}/api/os/${osId}/pix`, {
    method: 'GET',
    headers: { ..._auth() },
  })
  return _json(resp)
}

export async function getLembretes(osId: string): Promise<import('./types').LembreteResponse[]> {
  const resp = await fetch(`${API_URL}/api/os/${osId}/lembretes`, {
    method: 'GET',
    headers: { ..._auth() },
  })
  return _json(resp)
}

export async function cancelLembrete(id: string): Promise<{ id: string; cancelado: boolean }> {
  const resp = await fetch(`${API_URL}/api/lembretes/${id}`, {
    method: 'DELETE',
    headers: { ..._auth() },
  })
  return _json(resp)
}

export async function getDashboard(): Promise<import('./types').DashboardResponse> {
  const resp = await fetch(`${API_URL}/api/dashboard`, {
    method: 'GET',
    headers: { ..._auth() },
  })
  return _json(resp)
}

export async function listarDespesas(sinceDays?: number): Promise<import('./types').Despesa[]> {
  const url = new URL(`${API_URL}/api/despesas`)
  if (sinceDays !== undefined) url.searchParams.set('since_days', String(sinceDays))
  const resp = await fetch(url.toString(), { headers: { ..._auth() } })
  return _json(resp)
}

export async function criarDespesa(body: {
  descricao: string
  valor: number
  categoria?: import('./types').DespesaCategoria | null
}): Promise<import('./types').Despesa> {
  const resp = await fetch(`${API_URL}/api/despesas`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ..._auth() },
    body: JSON.stringify({ ...body, valor: body.valor.toFixed(2) }),
  })
  return _json(resp)
}

export async function deletarDespesa(id: string): Promise<void> {
  const resp = await fetch(`${API_URL}/api/despesas/${id}`, {
    method: 'DELETE',
    headers: { ..._auth() },
  })
  if (!resp.ok && resp.status !== 204) {
    throw new Error(`${resp.status}: ${await resp.text()}`)
  }
}

export async function listarEstoque(opts?: {
  apenasAtivos?: boolean
  apenasBaixo?: boolean
  categoria?: import('./types').PecaCategoria
}): Promise<import('./types').Peca[]> {
  const url = new URL(`${API_URL}/api/estoque`)
  if (opts?.apenasAtivos !== undefined)
    url.searchParams.set('apenas_ativos', String(opts.apenasAtivos))
  if (opts?.apenasBaixo) url.searchParams.set('apenas_baixo', 'true')
  if (opts?.categoria) url.searchParams.set('categoria', opts.categoria)
  const resp = await fetch(url.toString(), { headers: { ..._auth() } })
  return _json(resp)
}

export async function criarPeca(body: {
  descricao: string
  sku?: string | null
  marca?: string | null
  categoria?: import('./types').PecaCategoria | null
  quantidade?: number
  quantidade_minima?: number
  valor_compra?: number | null
  valor_venda?: number | null
  fornecedor_id?: string | null
}): Promise<import('./types').Peca> {
  const payload: Record<string, unknown> = { ...body }
  if (body.valor_compra !== undefined && body.valor_compra !== null) {
    payload.valor_compra = body.valor_compra.toFixed(2)
  }
  if (body.valor_venda !== undefined && body.valor_venda !== null) {
    payload.valor_venda = body.valor_venda.toFixed(2)
  }
  const resp = await fetch(`${API_URL}/api/estoque`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ..._auth() },
    body: JSON.stringify(payload),
  })
  return _json(resp)
}

export async function atualizarPeca(
  id: string,
  body: Partial<{
    descricao: string
    sku: string | null
    marca: string | null
    categoria: import('./types').PecaCategoria | null
    quantidade_minima: number
    valor_compra: number | null
    valor_venda: number | null
    fornecedor_id: string | null
    ativo: boolean
  }>,
): Promise<import('./types').Peca> {
  const payload: Record<string, unknown> = { ...body }
  if (body.valor_compra !== undefined && body.valor_compra !== null) {
    payload.valor_compra = body.valor_compra.toFixed(2)
  }
  if (body.valor_venda !== undefined && body.valor_venda !== null) {
    payload.valor_venda = body.valor_venda.toFixed(2)
  }
  const resp = await fetch(`${API_URL}/api/estoque/${id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', ..._auth() },
    body: JSON.stringify(payload),
  })
  return _json(resp)
}

export async function movimentoEstoque(
  id: string,
  delta: number,
): Promise<import('./types').Peca> {
  const resp = await fetch(`${API_URL}/api/estoque/${id}/movimento`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ..._auth() },
    body: JSON.stringify({ delta }),
  })
  return _json(resp)
}

export async function deletarPeca(id: string): Promise<void> {
  const resp = await fetch(`${API_URL}/api/estoque/${id}`, {
    method: 'DELETE',
    headers: { ..._auth() },
  })
  if (!resp.ok && resp.status !== 204) {
    throw new Error(`${resp.status}: ${await resp.text()}`)
  }
}

export async function listarAgenda(opts?: {
  from?: Date
  to?: Date
}): Promise<import('./types').Agendamento[]> {
  const url = new URL(`${API_URL}/api/agenda`)
  if (opts?.from) url.searchParams.set('from', opts.from.toISOString())
  if (opts?.to) url.searchParams.set('to', opts.to.toISOString())
  const resp = await fetch(url.toString(), { headers: { ..._auth() } })
  return _json(resp)
}

export async function criarAgendamento(body: {
  titulo: string
  data_inicio: string
  duracao_minutos?: number
  descricao?: string | null
  cliente_id?: string | null
  veiculo_id?: string | null
  mecanico_id?: string | null
  os_id?: string | null
  cliente_nome?: string | null
  cliente_telefone?: string | null
  veiculo_placa?: string | null
}): Promise<import('./types').Agendamento> {
  const resp = await fetch(`${API_URL}/api/agenda`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ..._auth() },
    body: JSON.stringify(body),
  })
  return _json(resp)
}

export async function atualizarAgendamento(
  id: string,
  body: Partial<{
    titulo: string
    data_inicio: string
    duracao_minutos: number
    descricao: string | null
    status: import('./types').AgendamentoStatus
    cliente_id: string | null
    veiculo_id: string | null
    mecanico_id: string | null
    os_id: string | null
    cliente_nome: string | null
    cliente_telefone: string | null
    veiculo_placa: string | null
  }>,
): Promise<import('./types').Agendamento> {
  const resp = await fetch(`${API_URL}/api/agenda/${id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', ..._auth() },
    body: JSON.stringify(body),
  })
  return _json(resp)
}

export async function deletarAgendamento(id: string): Promise<void> {
  const resp = await fetch(`${API_URL}/api/agenda/${id}`, {
    method: 'DELETE',
    headers: { ..._auth() },
  })
  if (!resp.ok && resp.status !== 204) {
    throw new Error(`${resp.status}: ${await resp.text()}`)
  }
}

export async function getClientes(): Promise<import('./types').ClienteListItem[]> {
  const resp = await fetch(`${API_URL}/api/clientes`, {
    method: 'GET',
    headers: { ..._auth() },
  })
  return _json(resp)
}

export async function getClientesRetorno(): Promise<import('./types').ClienteListItem[]> {
  const resp = await fetch(`${API_URL}/api/clientes/retorno`, {
    method: 'GET',
    headers: { ..._auth() },
  })
  return _json(resp)
}

export async function getCliente(id: string): Promise<import('./types').ClienteDetalhe> {
  const resp = await fetch(`${API_URL}/api/clientes/${id}`, {
    method: 'GET',
    headers: { ..._auth() },
  })
  return _json(resp)
}

export async function updateCliente(
  id: string,
  body: Partial<{ nome: string; telefone: string; email: string }>,
): Promise<import('./types').ClienteDetalhe> {
  const resp = await fetch(`${API_URL}/api/clientes/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', ..._auth() },
    body: JSON.stringify(body),
  })
  return _json(resp)
}

export async function criarCliente(body: {
  nome: string
  telefone: string
  email?: string | null
}): Promise<import('./types').ClienteListItem> {
  const resp = await fetch(`${API_URL}/api/clientes`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ..._auth() },
    body: JSON.stringify(body),
  })
  return _json(resp)
}

export async function downloadClientesCSV(): Promise<void> {
  const resp = await fetch(`${API_URL}/api/clientes.csv`, {
    headers: { ..._auth() },
  })
  if (!resp.ok) throw new Error(`${resp.status}`)
  const blob = await resp.blob()
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  const today = new Date().toISOString().slice(0, 10)
  a.download = `clientes-${today}.csv`
  document.body.appendChild(a)
  a.click()
  a.remove()
  URL.revokeObjectURL(url)
}

export async function criarVeiculo(body: {
  cliente_id: string
  placa: string
  marca: string
  modelo: string
  ano: number
  cor?: string | null
}): Promise<{
  id: string
  placa: string
  marca: string
  modelo: string
  ano: number
  total_os: number
  ultima_visita: string | null
}> {
  const resp = await fetch(`${API_URL}/api/veiculos`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ..._auth() },
    body: JSON.stringify(body),
  })
  return _json(resp)
}

export interface VeiculoOSResumo {
  id: string
  numero: string
  status: string
  tipo_servico: string | null
  descricao_estruturada: string | null
  total: string
  criado_em: string
  aprovado_em: string | null
}

export interface VeiculoHistorico {
  id: string
  placa: string
  marca: string
  modelo: string
  ano: number
  cor: string | null
  cliente_id: string
  cliente_nome: string
  cliente_telefone: string
  total_visitas: number
  ultima_visita: string | null
  historico: VeiculoOSResumo[]
}

/**
 * Lookup vehicle by placa. Returns null when no vehicle with this placa
 * is registered in the current oficina (backend 404 → null instead of
 * throw so the autofill flow can treat "new vehicle" as the default).
 */
export async function getVeiculoByPlaca(placa: string): Promise<VeiculoHistorico | null> {
  const clean = placa.toUpperCase().replace(/[^A-Z0-9]/g, '')
  if (clean.length < 7) return null
  const resp = await fetch(`${API_URL}/api/veiculos/${encodeURIComponent(clean)}`, {
    headers: { ..._auth() },
  })
  if (resp.status === 404) return null
  if (!resp.ok) {
    throw new Error(`${resp.status}: ${await resp.text()}`)
  }
  return resp.json() as Promise<VeiculoHistorico>
}

export async function getCotacao(osId: string, q: string): Promise<import('./types').CotacaoResponse> {
  const resp = await fetch(`${API_URL}/api/os/${osId}/cotacao?q=${encodeURIComponent(q)}`, {
    method: 'GET',
    headers: { ..._auth() },
  })
  return _json(resp)
}

export interface PedirPecaRequest {
  part_number: string
  supplier_name: string
  part_description: string
  price: string
  quantidade?: number
  fornecedor_id?: string | null
  fornecedor_whatsapp?: string | null
  salvar_fornecedor?: boolean
}

export interface PedirPecaResponse {
  pedido_id: string
  status: 'enviado_whatsapp' | 'aguardando_envio_manual' | 'solicitado'
  fornecedor_whatsapp: string | null
  wa_link: string | null
}

export async function pedirPeca(osId: string, body: PedirPecaRequest): Promise<PedirPecaResponse> {
  const resp = await fetch(`${API_URL}/api/os/${osId}/cotacao/pedir`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ..._auth() },
    body: JSON.stringify(body),
  })
  return _json(resp)
}

export async function getPedidos(osId: string): Promise<import('./types').PedidoPeca[]> {
  const resp = await fetch(`${API_URL}/api/os/${osId}/pedidos`, {
    method: 'GET',
    headers: { ..._auth() },
  })
  return _json(resp)
}

export async function getAllPedidos(abertos = true): Promise<import('./types').PedidoPeca[]> {
  const resp = await fetch(`${API_URL}/api/pedidos?abertos=${abertos}`, {
    method: 'GET',
    headers: { ..._auth() },
  })
  return _json(resp)
}

export async function patchPedido(
  id: string,
  status: 'aguardando_envio_manual' | 'enviado_whatsapp' | 'concluido' | 'cancelado',
): Promise<import('./types').PedidoPeca> {
  const resp = await fetch(`${API_URL}/api/pedidos/${id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', ..._auth() },
    body: JSON.stringify({ status }),
  })
  return _json(resp)
}

export async function imprimirPedido(id: string): Promise<void> {
  const resp = await fetch(`${API_URL}/api/pedidos/${id}/imprimir`, {
    method: 'GET',
    headers: { ..._auth() },
  })
  if (!resp.ok) {
    throw new Error(`${resp.status}: ${await resp.text()}`)
  }
  const html = await resp.text()
  const w = window.open('', '_blank', 'width=820,height=900')
  if (!w) {
    throw new Error('Pop-up bloqueado. Permita pop-ups deste site e tente novamente.')
  }
  w.document.open()
  w.document.write(html)
  w.document.close()
}

export async function getFornecedores(onlyActive = false): Promise<import('./types').Fornecedor[]> {
  const resp = await fetch(`${API_URL}/api/fornecedores?only_active=${onlyActive}`, {
    method: 'GET',
    headers: { ..._auth() },
  })
  return _json(resp)
}

export async function criarFornecedor(body: {
  nome: string
  whatsapp?: string | null
  especialidade?: string | null
}): Promise<import('./types').Fornecedor> {
  const resp = await fetch(`${API_URL}/api/fornecedores`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ..._auth() },
    body: JSON.stringify(body),
  })
  return _json(resp)
}

export async function patchFornecedor(
  id: string,
  data: { nome?: string; whatsapp?: string | null; especialidade?: string | null; ativo?: boolean },
): Promise<import('./types').Fornecedor> {
  const resp = await fetch(`${API_URL}/api/fornecedores/${id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', ..._auth() },
    body: JSON.stringify(data),
  })
  return _json(resp)
}

export async function getMecanicos(): Promise<import('./types').MecanicoResponse[]> {
  const resp = await fetch(`${API_URL}/api/mecanicos`, {
    method: 'GET',
    headers: { ..._auth() },
  })
  return _json(resp)
}

export async function criarMecanico(body: {
  nome: string
  especialidade?: string
  comissao_pct?: number | null
}): Promise<import('./types').MecanicoResponse> {
  const resp = await fetch(`${API_URL}/api/mecanicos`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ..._auth() },
    body: JSON.stringify(body),
  })
  return _json(resp)
}

export async function atribuirMecanico(osId: string, mecanicoId: string | null): Promise<void> {
  const resp = await fetch(`${API_URL}/api/os/${osId}/mecanico`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', ..._auth() },
    body: JSON.stringify({ mecanico_id: mecanicoId }),
  })
  if (!resp.ok) {
    const detail = await resp.text()
    throw new Error(`${resp.status}: ${detail}`)
  }
}

export async function loginOficina(
  email: string,
  senha: string,
): Promise<{ api_key: string; oficina_id: string; nome: string }> {
  const resp = await fetch(`${API_URL}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, senha }),
  })
  if (!resp.ok) {
    const status = resp.status
    throw { status }
  }
  return resp.json()
}

export async function signupOficina(
  nome: string,
  email: string,
  senha: string,
): Promise<{ api_key: string; oficina_id: string; nome: string }> {
  const resp = await fetch(`${API_URL}/api/auth/signup`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ nome, email, senha }),
  })
  if (!resp.ok) {
    const status = resp.status
    throw { status }
  }
  return resp.json()
}

export async function forgotPassword(email: string): Promise<void> {
  // Backend always returns 204 — never reveals whether the email exists.
  // We only check transport-level errors here.
  const resp = await fetch(`${API_URL}/api/auth/forgot`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email }),
  })
  if (resp.status >= 500) {
    throw new Error('Falha de servidor ao solicitar reset')
  }
}

export async function resetPasswordWithToken(token: string, nova_senha: string): Promise<void> {
  const resp = await fetch(`${API_URL}/api/auth/reset`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ token, nova_senha }),
  })
  if (!resp.ok) {
    const body = await resp.json().catch(() => ({}))
    throw new Error(body.detail ?? 'Falha ao redefinir senha')
  }
}

export interface OficinaMeResponse {
  oficina_id: string
  nome: string
  email: string
  pix_key: string | null
  cnpj: string | null
  nfse_provider: string | null
  inscricao_municipal: string | null
  municipio_codigo_ibge: string | null
  endereco: string | null
  cidade: string | null
  estado: string | null
  cep: string | null
  horario_inicio: string | null
  horario_fim: string | null
  dias_funcionamento: string | null
  logo_url: string | null
  whatsapp_from: string | null
  user_role: 'admin' | 'gerente' | 'mecanico' | 'recepcao'
  user_nome: string | null
  user_email: string | null
}

export async function getMe(): Promise<OficinaMeResponse> {
  const resp = await fetch(`${API_URL}/api/auth/me`, {
    method: 'GET',
    headers: { ..._auth() },
  })
  return _json(resp)
}

export async function patchMe(data: {
  nome?: string
  pix_key?: string | null
  cnpj?: string | null
  nfse_provider?: string | null
  inscricao_municipal?: string | null
  municipio_codigo_ibge?: string | null
  endereco?: string | null
  cidade?: string | null
  estado?: string | null
  cep?: string | null
  horario_inicio?: string | null
  horario_fim?: string | null
  dias_funcionamento?: string | null
  email?: string
}): Promise<OficinaMeResponse> {
  const resp = await fetch(`${API_URL}/api/auth/me`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', ..._auth() },
    body: JSON.stringify(data),
  })
  return _json(resp)
}

export async function changePassword(data: {
  senha_atual: string
  nova_senha: string
}): Promise<void> {
  const resp = await fetch(`${API_URL}/api/auth/me/password`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ..._auth() },
    body: JSON.stringify(data),
  })
  if (!resp.ok) {
    const body = await resp.json().catch(() => ({}))
    throw new Error(body.detail ?? `${resp.status}`)
  }
}

export async function uploadLogo(file: File): Promise<OficinaMeResponse> {
  const form = new FormData()
  form.append('file', file)
  const resp = await fetch(`${API_URL}/api/auth/me/logo`, {
    method: 'POST',
    headers: { ..._auth() },
    body: form,
  })
  if (!resp.ok) {
    const body = await resp.json().catch(() => ({}))
    throw new Error(body.detail ?? `${resp.status}`)
  }
  return resp.json()
}

export async function deleteLogo(): Promise<OficinaMeResponse> {
  const resp = await fetch(`${API_URL}/api/auth/me/logo`, {
    method: 'DELETE',
    headers: { ..._auth() },
  })
  if (!resp.ok) {
    const body = await resp.json().catch(() => ({}))
    throw new Error(body.detail ?? `${resp.status}`)
  }
  return resp.json()
}

export interface OnboardingItem {
  key: string
  label: string
  description: string
  cta_label: string
  cta_href: string
  done: boolean
}

export interface OnboardingStatus {
  visible: boolean
  progress: number
  items: OnboardingItem[]
  dismissed: boolean
}

export async function getOnboardingStatus(): Promise<OnboardingStatus> {
  const resp = await fetch(`${API_URL}/api/onboarding/status`, {
    headers: { ..._auth() },
  })
  return _json(resp)
}

export async function dismissOnboarding(): Promise<void> {
  const resp = await fetch(`${API_URL}/api/onboarding/dismiss`, {
    method: 'POST',
    headers: { ..._auth() },
  })
  if (!resp.ok) {
    const body = await resp.json().catch(() => ({}))
    throw new Error(body.detail ?? `${resp.status}`)
  }
}

// ─── Chat (Mecaniko shared WhatsApp inbox) ────────────────────────────

export interface ChatInboxEntry {
  cliente_id: string
  cliente_nome: string
  cliente_telefone: string
  last_message_body: string
  last_message_direction: 'inbound' | 'outbound'
  last_message_at: string
  unread_count: number
}

export interface ChatMessage {
  id: string
  direction: 'inbound' | 'outbound'
  body: string
  status: 'queued' | 'sent' | 'delivered' | 'read' | 'failed' | 'undelivered' | null
  status_at: string | null
  template_name: string | null
  os_id: string | null
  sent_at: string
  read_by_at: string | null
}

export interface ChatThread {
  cliente_id: string
  cliente_nome: string
  cliente_telefone: string
  messages: ChatMessage[]
  within_window: boolean
  last_inbound_at: string | null
}

export async function getChatInbox(): Promise<ChatInboxEntry[]> {
  const resp = await fetch(`${API_URL}/api/chat/inbox`, { headers: { ..._auth() } })
  return _json(resp)
}

export async function getChatUnread(): Promise<{ total: number }> {
  const resp = await fetch(`${API_URL}/api/chat/unread-count`, { headers: { ..._auth() } })
  return _json(resp)
}

export async function getChatThread(clienteId: string): Promise<ChatThread> {
  const resp = await fetch(`${API_URL}/api/chat/${clienteId}`, { headers: { ..._auth() } })
  return _json(resp)
}

export async function sendChatMessage(
  clienteId: string,
  body: string,
): Promise<{ sent: boolean; message_sid: string | null }> {
  const resp = await fetch(`${API_URL}/api/chat/${clienteId}/message`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ..._auth() },
    body: JSON.stringify({ body }),
  })
  if (!resp.ok) {
    const b = await resp.json().catch(() => ({}))
    throw new Error(b.detail ?? `${resp.status}`)
  }
  return resp.json()
}

export async function sendChatTemplate(
  clienteId: string,
  template: string,
  variables?: Record<string, string>,
  osId?: string,
): Promise<{ sent: boolean; message_sid: string | null }> {
  const resp = await fetch(`${API_URL}/api/chat/${clienteId}/template`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ..._auth() },
    body: JSON.stringify({ template, variables, os_id: osId }),
  })
  if (!resp.ok) {
    const b = await resp.json().catch(() => ({}))
    throw new Error(b.detail ?? `${resp.status}`)
  }
  return resp.json()
}

export async function markChatRead(clienteId: string): Promise<void> {
  await fetch(`${API_URL}/api/chat/${clienteId}/read`, {
    method: 'POST',
    headers: { ..._auth() },
  })
}

export async function patchMecanico(
  id: string,
  data: {
    nome?: string
    especialidade?: string | null
    ativo?: boolean
    comissao_pct?: number | null
  },
): Promise<import('./types').MecanicoResponse> {
  const resp = await fetch(`${API_URL}/api/mecanicos/${id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', ..._auth() },
    body: JSON.stringify(data),
  })
  return _json(resp)
}

export interface IntegrationsStatus {
  whatsapp: {
    connected: boolean
    from_number: string | null
    mode: 'sandbox' | 'production' | 'off'
  }
  nfse: {
    connected: boolean
    provider: string | null
    cnpj: string | null
    inscricao_municipal: string | null
    municipio_codigo_ibge: string | null
    mode: 'sandbox' | 'production' | 'ready' | 'pending'
  }
  pix: {
    connected: boolean
    key: string | null
  }
  cotacao: {
    /** True only when ANTHROPIC_API_KEY is set AND COTACAO_LLM_ENABLED is on.
     * False = the panel returns 3 hardcoded MecanizouStub rows. */
    connected: boolean
    enabled: boolean
    has_key: boolean
    mode: 'live' | 'stub'
  }
}

export async function getIntegrationsStatus(): Promise<IntegrationsStatus> {
  const resp = await fetch(`${API_URL}/api/auth/me/integrations`, {
    method: 'GET',
    headers: { ..._auth() },
  })
  return _json(resp)
}

export async function testWhatsApp(telefone: string): Promise<{ status: string; telefone: string }> {
  const resp = await fetch(`${API_URL}/api/auth/me/whatsapp/test`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ..._auth() },
    body: JSON.stringify({ telefone }),
  })
  if (!resp.ok) {
    const body = await resp.json().catch(() => ({}))
    throw new Error(body.detail ?? `${resp.status}`)
  }
  return resp.json()
}

export async function testNFSe(): Promise<{
  numero_protocolo: string
  pdf_url: string | null
  emitida_em: string
  sandbox: boolean
}> {
  const resp = await fetch(`${API_URL}/api/auth/me/nfse/test`, {
    method: 'POST',
    headers: { ..._auth() },
  })
  if (!resp.ok) {
    const body = await resp.json().catch(() => ({}))
    throw new Error(body.detail ?? `${resp.status}`)
  }
  return resp.json()
}

export type UserRole = 'admin' | 'gerente' | 'mecanico' | 'recepcao'

export interface UsuarioResponse {
  id: string
  nome: string
  email: string
  role: UserRole
  ativo: boolean
  criado_em: string
}

export interface UsuarioComChave extends UsuarioResponse {
  api_key: string
}

export async function listarUsuarios(): Promise<UsuarioResponse[]> {
  const resp = await fetch(`${API_URL}/api/users`, { headers: { ..._auth() } })
  return _json(resp)
}

export async function criarUsuario(body: {
  nome: string
  email: string
  senha: string
  role: UserRole
}): Promise<UsuarioComChave> {
  const resp = await fetch(`${API_URL}/api/users`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ..._auth() },
    body: JSON.stringify(body),
  })
  return _json(resp)
}

export async function atualizarUsuario(
  id: string,
  body: { nome?: string; role?: UserRole; ativo?: boolean },
): Promise<UsuarioResponse> {
  const resp = await fetch(`${API_URL}/api/users/${id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', ..._auth() },
    body: JSON.stringify(body),
  })
  return _json(resp)
}

export async function resetarSenhaUsuario(id: string, nova_senha: string): Promise<void> {
  const resp = await fetch(`${API_URL}/api/users/${id}/password`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ..._auth() },
    body: JSON.stringify({ nova_senha }),
  })
  if (!resp.ok) {
    const body = await resp.json().catch(() => ({}))
    throw new Error(body.detail ?? `${resp.status}`)
  }
}

export async function regenerarChaveUsuario(id: string): Promise<UsuarioComChave> {
  const resp = await fetch(`${API_URL}/api/users/${id}/regenerate-key`, {
    method: 'POST',
    headers: { ..._auth() },
  })
  return _json(resp)
}

export async function deletarUsuario(id: string): Promise<void> {
  const resp = await fetch(`${API_URL}/api/users/${id}`, {
    method: 'DELETE',
    headers: { ..._auth() },
  })
  if (!resp.ok) {
    const body = await resp.json().catch(() => ({}))
    throw new Error(body.detail ?? `${resp.status}`)
  }
}

export interface AuditLogEntry {
  id: string
  user_id: string | null
  user_email: string | null
  user_role: string | null
  action: string
  target_type: string | null
  target_id: string | null
  meta: Record<string, unknown> | null
  criado_em: string
}

export interface WorkspaceEntry {
  oficina_id: string
  nome: string
  role: UserRole
  is_default: boolean
}

export async function listarWorkspaces(): Promise<WorkspaceEntry[]> {
  const resp = await fetch(`${API_URL}/api/oficinas/me`, {
    headers: { ..._auth() },
  })
  return _json(resp)
}

export interface MemberEntry {
  user_id: string
  nome: string
  email: string
  role: UserRole
  /** True when the user's primary oficina is this one (created here);
   * false when they were granted access from elsewhere. */
  is_primary: boolean
}

/** Everyone with access to the current oficina — primaries + guests. */
export async function listarMembros(): Promise<MemberEntry[]> {
  const resp = await fetch(`${API_URL}/api/oficinas/memberships`, {
    headers: { ..._auth() },
  })
  return _json(resp)
}

/** Grant an existing usuario (by email) access to the current oficina. */
export async function adicionarMembro(body: {
  email: string
  role: UserRole
}): Promise<WorkspaceEntry> {
  const resp = await fetch(`${API_URL}/api/oficinas/memberships`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ..._auth() },
    body: JSON.stringify(body),
  })
  if (!resp.ok) {
    const detail = await resp.json().catch(() => ({}))
    throw new Error(detail.detail ?? `${resp.status}`)
  }
  return resp.json() as Promise<WorkspaceEntry>
}

/** Remove a member's access to the current oficina. Cannot revoke self. */
export async function removerMembro(userId: string): Promise<void> {
  const resp = await fetch(`${API_URL}/api/oficinas/memberships/${userId}`, {
    method: 'DELETE',
    headers: { ..._auth() },
  })
  if (!resp.ok) {
    const detail = await resp.json().catch(() => ({}))
    throw new Error(detail.detail ?? `${resp.status}`)
  }
}

export async function listarAuditLog(opts?: {
  limit?: number
  from?: string
  action_prefix?: string
  target_type?: string
  target_id?: string
}): Promise<AuditLogEntry[]> {
  const params = new URLSearchParams()
  if (opts?.limit) params.set('limit', String(opts.limit))
  if (opts?.from) params.set('from', opts.from)
  if (opts?.action_prefix) params.set('action_prefix', opts.action_prefix)
  if (opts?.target_type) params.set('target_type', opts.target_type)
  if (opts?.target_id) params.set('target_id', opts.target_id)
  const qs = params.toString()
  const url = `${API_URL}/api/audit${qs ? '?' + qs : ''}`
  const resp = await fetch(url, { headers: { ..._auth() } })
  return _json(resp)
}

// --- Notificações -----------------------------------------------------------

export async function getNotificacoes(): Promise<import('./types').NotificacoesResponse> {
  const resp = await fetch(`${API_URL}/api/notificacoes`, {
    method: 'GET',
    headers: { ..._auth() },
  })
  return _json(resp)
}

export async function marcarNotificacaoLida(id: string): Promise<void> {
  const resp = await fetch(`${API_URL}/api/notificacoes/${id}/ler`, {
    method: 'POST',
    headers: { ..._auth() },
  })
  if (!resp.ok) throw new Error('Falha ao marcar notificação como lida')
}

export async function marcarTodasNotificacoesLidas(): Promise<void> {
  const resp = await fetch(`${API_URL}/api/notificacoes/ler-todas`, {
    method: 'POST',
    headers: { ..._auth() },
  })
  if (!resp.ok) throw new Error('Falha ao marcar notificações como lidas')
}
