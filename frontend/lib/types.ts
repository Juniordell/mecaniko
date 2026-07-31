export type WhatsAppStatus =
  | 'queued'
  | 'sent'
  | 'delivered'
  | 'read'
  | 'failed'
  | 'undelivered'

export type OSStatus =
  | 'rascunho'
  | 'aguardando_aprovacao'
  | 'aprovada'
  | 'em_andamento'
  | 'concluida'
  | 'pago'
  | 'cancelada'

export interface ItemOS {
  id: string
  descricao: string
  tipo: 'mao_obra' | 'peca'
  quantidade: string
  valor_unitario: string
  valor_total: string
  aprovado: boolean | null
  garantia_meses: number | null
}

export interface OrdemServico {
  id: string
  numero: string
  status: OSStatus
  criado_em: string
  veiculo_id: string
  fotos: string[]
  voz_url: string | null
  descricao_transcrita: string | null
  tipo_servico: string | null
  descricao_estruturada: string | null
  itens: ItemOS[]
  quilometragem: number | null
  total_mao_obra: string
  total_pecas: string
  desconto: string
  total: string
  token_aprovacao: string | null
  token_expira_em: string | null
  aprovado_em: string | null
  iniciado_em: string | null
  nfse_numero: string | null
  nfse_pdf_url: string | null
  nfse_emitida_em: string | null
  whatsapp_status: WhatsAppStatus | null
  whatsapp_status_at: string | null
  mecanico_id: string | null
  mecanico_nome: string | null
  cliente_nome: string | null
  veiculo_placa: string | null
  veiculo_marca: string | null
  veiculo_modelo: string | null
  veiculo_ano: number | null
  veiculo_cor: string | null
}

export interface AprovacaoView {
  os_id: string
  numero: string
  status: OSStatus
  descricao: string | null
  tipo_servico: string | null
  total: string
  expira_em: string | null
  oficina_nome: string | null
  oficina_logo_url: string | null
  itens: ItemOS[]
}

export interface TraceEvent {
  tools_called: string[]
  total_steps: number
  latency_ms: number
  hallucinated: boolean
  confidence: number
}

export interface ItemInput {
  descricao: string
  tipo: 'mao_obra' | 'peca'
  quantidade: number
  valor_unitario: string
}

export interface Veiculo {
  id: string
  placa: string
  marca: string
  modelo: string
  ano: number
}

export interface ClienteListItem {
  id: string
  nome: string
  telefone: string
  email?: string | null
  ultima_visita: string | null
  total_gasto: string
  total_os: number
  total_veiculos?: number
  dias_desde_ultima_visita?: number | null
}

export interface ClienteDetalhe {
  id: string
  nome: string
  telefone: string
  email: string | null
  veiculos: (Veiculo & { total_os: number; ultima_visita: string | null })[]
}

export interface LembreteResponse {
  id: string
  os_id: string
  dias: 30 | 60 | 90
  enviar_em: string
  enviado: boolean
  enviado_em: string | null
  cancelado: boolean
  veiculo_descricao: string
}

export interface PixResponse {
  pix_copia_cola: string
  qr_image_base64: string
  valor: string
  os_numero: string
}

export interface DashboardResponse {
  faturamento_mes: string
  faturamento_mes_anterior: string
  ticket_medio: string
  total_mao_obra_mes: string
  total_pecas_mes: string
  os_abertas: number
  os_rascunho: number
  os_em_andamento: number
  os_aguardando: number
  os_concluidas_mes: number
  top_clientes: { cliente_id: string; cliente_nome: string; total_gasto: string; total_os: number }[]
  servicos_mes: { tipo_servico: string; total_os: number; faturamento: string }[]
  faturamento_por_dia: [string, string][]
  os_concluidas_por_dia: [string, number][]
  ticket_medio_por_dia: [string, string][]
  faturamento_por_status: Record<string, string>
  comissoes_mes: ComissaoItem[]
  proximos_retornos: { cliente_nome: string; veiculo_descricao: string; dias_restantes: number }[]
  taxa_retorno: string
  periodo_inicio: string
  periodo_fim: string
  top_mecanico: TopMecanico | null
  mecanicos_ociosos: string[]
}

export interface CotacaoResult {
  supplier_name: string
  part_description: string
  part_number: string
  price: string
  availability: string
}

export interface CotacaoResponse {
  query: string
  os_id: string
  results: CotacaoResult[]
}

export interface PedirResponse {
  pedido_id: string
  status: 'solicitado'
}

export interface MecanicoResponse {
  id: string
  nome: string
  especialidade: string | null
  ativo: boolean
  comissao_pct?: string | null
}

export interface ComissaoItem {
  mecanico_id: string
  mecanico_nome: string
  comissao_pct: string
  total_mao_obra: string
  total_os: number
  comissao_valor: string
}

export type DespesaCategoria =
  | 'fornecedor'
  | 'salario'
  | 'aluguel'
  | 'energia'
  | 'agua'
  | 'internet'
  | 'marketing'
  | 'manutencao'
  | 'outros'

export interface Despesa {
  id: string
  descricao: string
  valor: string
  categoria: DespesaCategoria | null
  criado_em: string
}

export type PecaCategoria =
  | 'filtro'
  | 'freio'
  | 'motor'
  | 'suspensao'
  | 'eletrica'
  | 'fluido'
  | 'embreagem'
  | 'arrefecimento'
  | 'rodas'
  | 'outros'

export interface Peca {
  id: string
  descricao: string
  sku: string | null
  marca: string | null
  categoria: PecaCategoria | null
  quantidade: number
  quantidade_minima: number
  valor_compra: string | null
  valor_venda: string | null
  fornecedor_id: string | null
  ativo: boolean
  criado_em: string
  atualizado_em: string
  estoque_baixo: boolean
}

export type AgendamentoStatus =
  | 'agendado'
  | 'confirmado'
  | 'concluido'
  | 'cancelado'
  | 'faltou'

export interface Agendamento {
  id: string
  titulo: string
  data_inicio: string
  duracao_minutos: number
  descricao: string | null
  status: AgendamentoStatus
  cliente_id: string | null
  veiculo_id: string | null
  mecanico_id: string | null
  os_id: string | null
  cliente_nome: string | null
  cliente_telefone: string | null
  veiculo_placa: string | null
  mecanico_nome: string | null
  criado_em: string
  atualizado_em: string
}

export interface Fornecedor {
  id: string
  nome: string
  whatsapp: string | null
  especialidade: string | null
  ativo: boolean
}

export interface PedidoPeca {
  id: string
  os_id: string
  os_numero: string | null
  fornecedor_id: string | null
  fornecedor_nome: string
  fornecedor_whatsapp: string | null
  peca_descricao: string
  part_number: string | null
  valor: string
  quantidade: number
  status: 'enviado_whatsapp' | 'aguardando_envio_manual' | 'concluido' | 'cancelado'
  whatsapp_enviado_em: string | null
  criado_em: string
  wa_link: string | null
}

export interface TopMecanico {
  mecanico_id: string
  mecanico_nome: string
  total_faturado: string
  total_os: number
}

export interface NotificacaoItem {
  id: string
  tipo: string
  titulo: string
  corpo: string | null
  href: string | null
  lida: boolean
  criado_em: string
}

export interface NotificacoesResponse {
  itens: NotificacaoItem[]
  nao_lidas: number
}
