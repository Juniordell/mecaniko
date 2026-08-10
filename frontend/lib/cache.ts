'use client'

/**
 * Thin SWR wrappers for shared API resources.
 *
 * SWR auto-dedupes concurrent calls within a 2s window and revalidates on
 * window focus. Multiple components calling useOSList() all share one
 * underlying fetch; mutations should call mutateOSList() to invalidate.
 *
 * Pattern: each shared resource gets:
 *   - a stable key (string)
 *   - a useXxx hook returning { data, error, isLoading, mutate }
 *   - a mutateXxx() helper to globally invalidate the key after mutations
 */

import useSWR, { mutate as globalMutate, type SWRConfiguration } from 'swr'
import {
  getMe,
  getOSList,
  getClientes,
  getClientesRetorno,
  getDashboard,
  getAllPedidos,
  getCliente,
  getMecanicos,
  getFornecedores,
  listarDespesas,
  listarEstoque,
  listarAgenda,
  listarUsuarios,
  listarWorkspaces,
  getOnboardingStatus,
  getChatInbox,
  getChatThread,
  getChatUnread,
  getNotificacoes,
} from './api'
import type {
  UsuarioResponse,
  WorkspaceEntry,
  OnboardingStatus,
  ChatInboxEntry,
  ChatThread,
} from './api'
import type {
  OficinaMeResponse,
} from './api'
import type {
  OrdemServico,
  ClienteListItem,
  ClienteDetalhe,
  DashboardResponse,
  MecanicoResponse,
  Fornecedor,
  PedidoPeca,
  Despesa,
  Peca,
  PecaCategoria,
  Agendamento,
} from './types'

const KEYS = {
  me: 'me',
  osList: 'os-list',
  dashboard: 'dashboard',
  clientes: 'clientes',
  clientesRetorno: 'clientes-retorno',
  cliente: (id: string) => `cliente:${id}`,
  pedidos: (open: boolean) => `pedidos:${open ? 'open' : 'all'}`,
  mecanicos: 'mecanicos',
  fornecedores: (apenasAtivos: boolean) =>
    `fornecedores:${apenasAtivos ? 'ativos' : 'all'}`,
  despesas: (sinceDays?: number) =>
    sinceDays ? `despesas:${sinceDays}` : 'despesas:all',
}

const config: SWRConfiguration = {
  revalidateOnFocus: false,
  dedupingInterval: 2000,
  errorRetryCount: 1,
  onError: handleAuthError,
}

/**
 * A 401 from any shared fetch means the stored key is no longer valid — most
 * commonly because logging in on another device rotated it (single active
 * session per user). Clear the stale credential and send the user to re-login
 * instead of leaving them on error/empty states. api.ts formats fetch errors
 * as `"<status>: <detail>"`, so a 401 shows up as a message starting "401".
 */
function handleAuthError(err: unknown): void {
  if (typeof window === 'undefined') return
  if (!(err instanceof Error) || !err.message.startsWith('401')) return
  localStorage.removeItem('mecaniko_api_key')
  localStorage.removeItem('mecaniko_active_oficina')
  if (window.location.pathname !== '/login') {
    window.location.href = '/login'
  }
}

export function useMe() {
  return useSWR<OficinaMeResponse>(KEYS.me, getMe, config)
}

export function useOSList() {
  return useSWR<OrdemServico[]>(KEYS.osList, getOSList, config)
}
export function mutateOSList() {
  return globalMutate(KEYS.osList)
}

export function useDashboard() {
  return useSWR<DashboardResponse>(KEYS.dashboard, getDashboard, config)
}
export function mutateDashboard() {
  return globalMutate(KEYS.dashboard)
}

export function useClientes() {
  return useSWR<ClienteListItem[]>(KEYS.clientes, getClientes, config)
}
export function mutateClientes() {
  return globalMutate(KEYS.clientes)
}

export function useClientesRetorno() {
  return useSWR<ClienteListItem[]>(KEYS.clientesRetorno, getClientesRetorno, config)
}

export function useCliente(id: string | null | undefined) {
  return useSWR<ClienteDetalhe>(
    id ? KEYS.cliente(id) : null,
    () => getCliente(id as string),
    config,
  )
}
export function mutateCliente(id: string) {
  return globalMutate(KEYS.cliente(id))
}

export function usePedidos(open: boolean) {
  return useSWR<PedidoPeca[]>(KEYS.pedidos(open), () => getAllPedidos(open), config)
}
export function mutatePedidos(open: boolean) {
  return globalMutate(KEYS.pedidos(open))
}

export function useMecanicos() {
  return useSWR<MecanicoResponse[]>(KEYS.mecanicos, getMecanicos, config)
}
export function mutateMecanicos() {
  return globalMutate(KEYS.mecanicos)
}

export function useFornecedores(apenasAtivos: boolean = false) {
  return useSWR<Fornecedor[]>(
    KEYS.fornecedores(apenasAtivos),
    () => getFornecedores(apenasAtivos),
    config,
  )
}
export function mutateFornecedores() {
  return globalMutate(
    (key) => typeof key === 'string' && key.startsWith('fornecedores:'),
  )
}

export function useDespesas(sinceDays?: number) {
  return useSWR<Despesa[]>(
    KEYS.despesas(sinceDays),
    () => listarDespesas(sinceDays),
    config,
  )
}
export function mutateDespesas() {
  return globalMutate(
    (key) => typeof key === 'string' && key.startsWith('despesas:'),
  )
}

export function useEstoque(opts?: {
  apenasAtivos?: boolean
  apenasBaixo?: boolean
  categoria?: PecaCategoria
}) {
  const key = `estoque:${opts?.apenasAtivos ?? true}:${opts?.apenasBaixo ?? false}:${opts?.categoria ?? ''}`
  return useSWR<Peca[]>(key, () => listarEstoque(opts), config)
}
export function mutateEstoque() {
  return globalMutate(
    (key) => typeof key === 'string' && key.startsWith('estoque:'),
  )
}

export function useAgenda(opts?: { from?: Date; to?: Date }) {
  const key = `agenda:${opts?.from?.toISOString() ?? ''}:${opts?.to?.toISOString() ?? ''}`
  return useSWR<Agendamento[]>(key, () => listarAgenda(opts), config)
}
export function mutateAgenda() {
  return globalMutate(
    (key) => typeof key === 'string' && key.startsWith('agenda:'),
  )
}

export function useUsuarios() {
  return useSWR<UsuarioResponse[]>('usuarios', listarUsuarios, config)
}
export function mutateUsuarios() {
  return globalMutate('usuarios')
}

export function useWorkspaces() {
  return useSWR<WorkspaceEntry[]>('workspaces', listarWorkspaces, config)
}
export function mutateWorkspaces() {
  return globalMutate('workspaces')
}

export function useOnboarding() {
  return useSWR<OnboardingStatus>('onboarding', getOnboardingStatus, config)
}
export function mutateOnboarding() {
  return globalMutate('onboarding')
}

// Chat: inbox polls every 15s when visible (new inbound shows up <30s).
// Thread polls every 10s when open. Unread badge polls every 30s app-wide.
const chatPollingConfig: SWRConfiguration = {
  ...config,
  refreshInterval: 15_000,
}

export function useChatInbox() {
  return useSWR<ChatInboxEntry[]>('chat-inbox', getChatInbox, chatPollingConfig)
}
export function mutateChatInbox() {
  return globalMutate('chat-inbox')
}

export function useChatThread(clienteId: string | null | undefined) {
  return useSWR<ChatThread>(
    clienteId ? `chat-thread:${clienteId}` : null,
    () => getChatThread(clienteId as string),
    { ...config, refreshInterval: 10_000 },
  )
}
export function mutateChatThread(clienteId: string) {
  return globalMutate(`chat-thread:${clienteId}`)
}

export function useChatUnread() {
  return useSWR<{ total: number }>('chat-unread', getChatUnread, {
    ...config,
    refreshInterval: 30_000,
  })
}
export function mutateChatUnread() {
  return globalMutate('chat-unread')
}

export function useNotificacoes() {
  return useSWR<import('./types').NotificacoesResponse>('notificacoes', getNotificacoes, {
    ...config,
    refreshInterval: 30_000,
  })
}
export function mutateNotificacoes() {
  return globalMutate('notificacoes')
}
