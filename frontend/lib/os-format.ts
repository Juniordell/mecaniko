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

/* ---------------------------------------------------------------------------
 * Kanban column model + drag transitions.
 *
 * The board is a real control surface: dropping a card into a column runs
 * the matching status transition. But the OS lifecycle has a client-gated
 * step (approval happens via the customer link, not the shop), and the API
 * only exposes single-step endpoints (enviar / iniciar / concluir / pagar).
 * So each column maps to one status stage, and only the transitions the shop
 * can actually trigger are legal drags — the rest reject with a reason.
 * ------------------------------------------------------------------------- */

export type KanbanColumnId =
  | 'rascunho'
  | 'aguardando'
  | 'aprovada'
  | 'andamento'
  | 'concluida'

// tone values are a subset of StatusDot's DotTone (kept as literals so this
// module stays free of component imports).
export interface KanbanColumn {
  id: KanbanColumnId
  label: string
  statuses: OSStatus[]
  tone: 'neutral' | 'warn' | 'info' | 'progress' | 'success'
}

export const KANBAN_COLUMNS: KanbanColumn[] = [
  { id: 'rascunho', label: 'Rascunho', statuses: ['rascunho'], tone: 'neutral' },
  {
    id: 'aguardando',
    label: 'Aguardando aprovação',
    statuses: ['aguardando_aprovacao'],
    tone: 'warn',
  },
  { id: 'aprovada', label: 'Aprovada', statuses: ['aprovada'], tone: 'info' },
  {
    id: 'andamento',
    label: 'Em andamento',
    statuses: ['em_andamento'],
    tone: 'progress',
  },
  {
    id: 'concluida',
    label: 'Concluída',
    statuses: ['concluida', 'pago'],
    tone: 'success',
  },
]

/** Shop-triggerable single-endpoint transitions the board can perform. */
export type KanbanAction = 'enviar' | 'iniciar' | 'concluir'

export type TransitionResult =
  | { ok: true; action: KanbanAction; optimisticStatus: OSStatus }
  | { ok: false; reason: string | null } // reason null = silent no-op (same column)

export function columnIdForStatus(status: OSStatus): KanbanColumnId {
  for (const col of KANBAN_COLUMNS) {
    if (col.statuses.includes(status)) return col.id
  }
  return 'rascunho'
}

/**
 * Resolve a drag of a card (in `status`) onto `targetCol`. Returns the
 * transition to run, or a rejection with a customer-facing pt-BR reason
 * (null reason = dropped back on its own column, a silent no-op).
 */
export function kanbanTransition(
  status: OSStatus,
  targetCol: KanbanColumnId,
): TransitionResult {
  if (columnIdForStatus(status) === targetCol) return { ok: false, reason: null }
  switch (targetCol) {
    case 'aguardando':
      if (status === 'rascunho')
        return { ok: true, action: 'enviar', optimisticStatus: 'aguardando_aprovacao' }
      return { ok: false, reason: 'Só dá pra enviar pra aprovação a partir de um rascunho.' }
    case 'andamento':
      if (status === 'aprovada')
        return { ok: true, action: 'iniciar', optimisticStatus: 'em_andamento' }
      if (status === 'aguardando_aprovacao')
        return { ok: false, reason: 'O cliente precisa aprovar pelo link antes de iniciar.' }
      return { ok: false, reason: 'Inicie a OS só depois que ela for aprovada.' }
    case 'concluida':
      if (status === 'em_andamento')
        return { ok: true, action: 'concluir', optimisticStatus: 'concluida' }
      return { ok: false, reason: 'Conclua só uma OS que esteja em andamento.' }
    case 'aprovada':
      return { ok: false, reason: 'A aprovação é feita pelo cliente, pelo link enviado.' }
    case 'rascunho':
      return { ok: false, reason: 'Não dá pra voltar uma OS para rascunho.' }
  }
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
