/**
 * Shared formatting + heuristic helpers for OS-related rendering.
 *
 * Previously OSCard, OSKanbanCard, OSDrawer, and the /os list page each
 * inlined their own copies of formatPlaca / timeSince / priority logic.
 * Single source of truth here keeps them in sync when rules change.
 */

import type { OrdemServico, OSStatus } from './types'

export const formatPlaca = (placa: string | null | undefined): string => {
  if (!placa) return ''
  const clean = placa.replace(/[-\s]/g, '')
  if (clean.length === 7) return `${clean.slice(0, 3)}-${clean.slice(3)}`
  return clean
}

export const timeSince = (iso: string): string => {
  const diff = Date.now() - new Date(iso).getTime()
  const mins = Math.floor(diff / 60000)
  if (mins < 60) return `${mins}min`
  const hours = Math.floor(mins / 60)
  if (hours < 24) return `${hours}h`
  return `${Math.floor(hours / 24)}d`
}

export const timeSinceLong = (iso: string): string => {
  const diff = Date.now() - new Date(iso).getTime()
  const mins = Math.floor(diff / 60000)
  if (mins < 60) return `há ${mins} min`
  const hours = Math.floor(mins / 60)
  if (hours < 24) return `há ${hours}h`
  const days = Math.floor(hours / 24)
  if (days === 1) return 'ontem'
  return `há ${days} dias`
}

export type Priority = 'hi' | 'md' | 'lo'

export function priorityFor(status: OSStatus | string): Priority {
  if (status === 'aguardando_aprovacao') return 'hi'
  if (status === 'em_andamento') return 'md'
  return 'lo'
}

export function priorityColor(priority: Priority): string {
  if (priority === 'hi') return 'var(--red)'
  if (priority === 'md') return 'var(--accent)'
  return 'var(--ink-4)'
}

export const STATUS_LABEL: Record<OSStatus | string, string> = {
  rascunho: 'Rascunho',
  aguardando_aprovacao: 'Aguardando aprovação',
  aprovada: 'Aprovada',
  em_andamento: 'Em andamento',
  concluida: 'Concluída',
  pago: 'Pago',
  cancelada: 'Cancelada',
}

export function vehicleLabel(os: OrdemServico): string {
  return [os.veiculo_marca, os.veiculo_modelo, os.veiculo_ano]
    .filter(Boolean)
    .join(' ')
}

/**
 * Compute the heuristic tag chip color for tipo_servico.
 * Mirrors the kanban card mapping so list view + drawer stay aligned.
 */
const TIPO_TAG_COLOR: Record<string, string> = {
  motor: 'orange',
  freios: 'red',
  suspensao: 'violet',
  eletrica: 'amber',
  revisao: 'blue',
  manutencao_preventiva: 'green',
  manutencao_corretiva: 'orange',
}
export function tipoServicoColor(tipo: string | null | undefined): string {
  if (!tipo) return 'mute'
  return TIPO_TAG_COLOR[tipo] ?? 'mute'
}
