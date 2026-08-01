import { describe, it, expect } from 'vitest'
import {
  columnIdForStatus,
  kanbanTransition,
  KANBAN_COLUMNS,
} from '@/lib/os-format'
import type { OSStatus } from '@/lib/types'

describe('columnIdForStatus', () => {
  const cases: [OSStatus, string][] = [
    ['rascunho', 'rascunho'],
    ['aguardando_aprovacao', 'aguardando'],
    ['aprovada', 'aprovada'],
    ['em_andamento', 'andamento'],
    ['concluida', 'concluida'],
    ['pago', 'concluida'],
  ]
  it.each(cases)('%s → column %s', (status, col) => {
    expect(columnIdForStatus(status)).toBe(col)
  })

  it('every status maps into exactly one column', () => {
    const statuses: OSStatus[] = [
      'rascunho',
      'aguardando_aprovacao',
      'aprovada',
      'em_andamento',
      'concluida',
      'pago',
    ]
    for (const s of statuses) {
      const hits = KANBAN_COLUMNS.filter((c) => c.statuses.includes(s))
      expect(hits).toHaveLength(1)
    }
  })
})

describe('kanbanTransition — legal shop-triggerable moves', () => {
  it('rascunho → Aguardando aprovação runs enviar', () => {
    const t = kanbanTransition('rascunho', 'aguardando')
    expect(t).toEqual({
      ok: true,
      action: 'enviar',
      optimisticStatus: 'aguardando_aprovacao',
    })
  })

  it('aprovada → Em andamento runs iniciar', () => {
    const t = kanbanTransition('aprovada', 'andamento')
    expect(t).toEqual({
      ok: true,
      action: 'iniciar',
      optimisticStatus: 'em_andamento',
    })
  })

  it('em_andamento → Concluída runs concluir', () => {
    const t = kanbanTransition('em_andamento', 'concluida')
    expect(t).toEqual({
      ok: true,
      action: 'concluir',
      optimisticStatus: 'concluida',
    })
  })
})

describe('kanbanTransition — rejections with a reason', () => {
  it('rejects the client-gated approval step (aguardando → andamento)', () => {
    const t = kanbanTransition('aguardando_aprovacao', 'andamento')
    expect(t.ok).toBe(false)
    if (!t.ok) expect(t.reason).toMatch(/cliente precisa aprovar/i)
  })

  it('rejects skipping straight to concluída from rascunho', () => {
    const t = kanbanTransition('rascunho', 'concluida')
    expect(t.ok).toBe(false)
    if (!t.ok) expect(t.reason).toBeTruthy()
  })

  it('rejects moving back to rascunho', () => {
    const t = kanbanTransition('em_andamento', 'rascunho')
    expect(t.ok).toBe(false)
    if (!t.ok) expect(t.reason).toMatch(/rascunho/i)
  })

  it('rejects dropping into the shop-uncontrollable Aprovada column', () => {
    const t = kanbanTransition('aguardando_aprovacao', 'aprovada')
    expect(t.ok).toBe(false)
    if (!t.ok) expect(t.reason).toMatch(/cliente/i)
  })
})

describe('kanbanTransition — same-column drop is a silent no-op', () => {
  it('em_andamento dropped on Em andamento → ok:false, reason null', () => {
    const t = kanbanTransition('em_andamento', 'andamento')
    expect(t).toEqual({ ok: false, reason: null })
  })

  it('pago dropped on Concluída (its own column) → silent no-op', () => {
    const t = kanbanTransition('pago', 'concluida')
    expect(t).toEqual({ ok: false, reason: null })
  })
})
