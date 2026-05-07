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
  getDashboard,
  getAllPedidos,
  getCliente,
  getMecanicos,
  getFornecedores,
  listarDespesas,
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
