'use client'

import { FormField } from '@/components/primitives/FormField'
import { FieldGrid, FormAlert } from '@/components/primitives/Form'
import { Button } from '@/components/primitives/Button'

/**
 * OS line-item add/edit form (design rewrite Phase 2, 2026-05-16).
 * Replaces the two near-identical hand-rolled `inputCls` forms inside
 * /os/[id]. Pure presentation: all state + submit logic stays in the
 * page; this only renders FormField-wrapped `.input`/`.select` controls.
 *
 * Smoke-critical contracts preserved: the "Nova linha" heading, the
 * exact placeholders ("Descrição (ex: …)", "Qtd", "R$ 0,00"), and the
 * "Salvar" submit button (see e2e/smoke.spec.ts).
 */
export interface LineItemEditorProps {
  title: string
  descricao: string
  onDescricao: (v: string) => void
  descricaoPlaceholder?: string
  tipo: 'mao_obra' | 'peca'
  onTipo: (v: 'mao_obra' | 'peca') => void
  quantidade: string
  onQuantidade: (v: string) => void
  valorUnitario: string
  onValorUnitario: (v: string) => void
  garantiaMeses: string
  onGarantiaMeses: (v: string) => void
  error?: string | null
  onCancel: () => void
  onSubmit: () => void
  submitLabel?: string
  autoFocusDescricao?: boolean
  /** Add form submits on Enter in the descrição field. */
  submitOnEnter?: boolean
}

export function LineItemEditor({
  title,
  descricao,
  onDescricao,
  descricaoPlaceholder,
  tipo,
  onTipo,
  quantidade,
  onQuantidade,
  valorUnitario,
  onValorUnitario,
  garantiaMeses,
  onGarantiaMeses,
  error,
  onCancel,
  onSubmit,
  submitLabel = 'Salvar',
  autoFocusDescricao,
  submitOnEnter,
}: LineItemEditorProps) {
  return (
    <div className="border-t border-line-soft p-4 bg-surface-2 space-y-3">
      <p className="text-meta font-semibold text-ink-7 uppercase tracking-widest">
        {title}
      </p>

      <FormField label="Descrição">
        <input
          className="input"
          placeholder={descricaoPlaceholder}
          value={descricao}
          onChange={(e) => onDescricao(e.target.value)}
          autoFocus={autoFocusDescricao}
          onKeyDown={
            submitOnEnter
              ? (e) => {
                  if (e.key === 'Enter') onSubmit()
                }
              : undefined
          }
        />
      </FormField>

      <FieldGrid cols={3}>
        <FormField label="Tipo">
          <select
            className="select"
            value={tipo}
            onChange={(e) => onTipo(e.target.value as 'mao_obra' | 'peca')}
          >
            <option value="mao_obra">Mão de obra</option>
            <option value="peca">Peça</option>
          </select>
        </FormField>
        <FormField label="Qtd">
          <input
            type="number"
            min="1"
            className="input"
            placeholder="Qtd"
            value={quantidade}
            onChange={(e) => onQuantidade(e.target.value)}
          />
        </FormField>
        <FormField label="Valor unitário">
          <input
            type="number"
            min="0"
            step="0.01"
            className="input"
            placeholder="R$ 0,00"
            value={valorUnitario}
            onChange={(e) => onValorUnitario(e.target.value)}
          />
        </FormField>
      </FieldGrid>

      {tipo === 'peca' && (
        <FormField label="Garantia (meses)">
          <input
            type="number"
            min="0"
            max="120"
            placeholder="—"
            className="input max-w-[120px]"
            value={garantiaMeses}
            onChange={(e) => onGarantiaMeses(e.target.value)}
          />
        </FormField>
      )}

      {error && <FormAlert tone="error">{error}</FormAlert>}

      <div className="flex justify-end gap-2 pt-1">
        <Button variant="ghost" onClick={onCancel}>
          Cancelar
        </Button>
        <Button variant="primary" onClick={onSubmit}>
          {submitLabel}
        </Button>
      </div>
    </div>
  )
}
