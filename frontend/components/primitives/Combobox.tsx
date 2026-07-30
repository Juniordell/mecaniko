'use client'

import { useState } from 'react'
import * as RadixPopover from '@radix-ui/react-popover'
import { Command } from 'cmdk'
import { Icon } from './Icon'
import { LoadingDots } from './Spinner'

export interface ComboboxOption {
  value: string
  label: string
  /** Muted right-aligned hint (e.g. plate, price, phone). */
  hint?: string
}

interface ComboboxProps {
  options: ComboboxOption[]
  value: string | null
  onChange: (value: string) => void
  placeholder?: string
  searchPlaceholder?: string
  /** Async options: caller flips this while fetching. */
  loading?: boolean
  emptyText?: string
  disabled?: boolean
  /** Set when not wrapped in a FormField-labelled context. */
  'aria-label'?: string
  /** Forwarded so FormField can associate its label. */
  id?: string
  className?: string
}

/**
 * Searchable select (cmdk inside a Radix popover) — the replacement for
 * the app's 8 native `<select>`s and the bespoke MecanicoSelect.
 * Filtering, keyboard navigation, and typeahead come from cmdk; the
 * trigger renders with the `.select` control skin.
 */
export function Combobox({
  options,
  value,
  onChange,
  placeholder = 'Selecionar…',
  searchPlaceholder = 'Buscar…',
  loading,
  emptyText = 'Nenhum resultado',
  disabled,
  id,
  className = '',
  ...rest
}: ComboboxProps) {
  const [open, setOpen] = useState(false)
  const selected = options.find((o) => o.value === value) ?? null

  return (
    <RadixPopover.Root open={open} onOpenChange={setOpen}>
      <RadixPopover.Trigger asChild>
        <button
          type="button"
          id={id}
          disabled={disabled}
          role="combobox"
          aria-expanded={open}
          aria-label={rest['aria-label']}
          className={`select flex items-center justify-between gap-2 text-left ${className}`.trim()}
        >
          <span className={selected ? 'truncate' : 'truncate text-ink-6'}>
            {selected ? selected.label : placeholder}
          </span>
          <Icon name="chevron-down" size={14} className="shrink-0 text-ink-7" />
        </button>
      </RadixPopover.Trigger>
      <RadixPopover.Portal>
        <RadixPopover.Content
          align="start"
          sideOffset={6}
          /* trigger-width panel: dynamic layout, sanctioned inline style */
          style={{ width: 'var(--radix-popover-trigger-width)' }}
          className="z-popover bg-surface border border-line rounded-mk-md shadow-mk-md overflow-hidden"
        >
          <Command loop>
            <div className="relative border-b border-line-soft">
              <span
                className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-6"
                aria-hidden="true"
              >
                <Icon name="search" size={14} />
              </span>
              <Command.Input
                autoFocus
                placeholder={searchPlaceholder}
                className="w-full h-control-lg pl-9 pr-3 text-body bg-surface outline-none placeholder:text-ink-6"
              />
            </div>
            <Command.List className="max-h-[260px] overflow-y-auto p-1">
              {loading ? (
                <div className="flex items-center justify-center h-control-lg text-ink-7">
                  <LoadingDots />
                </div>
              ) : (
                <>
                  <Command.Empty className="px-3 py-3 text-caption text-ink-7">
                    {emptyText}
                  </Command.Empty>
                  {options.map((o) => (
                    <Command.Item
                      key={o.value}
                      value={o.label}
                      onSelect={() => {
                        onChange(o.value)
                        setOpen(false)
                      }}
                      className="flex items-center gap-2 h-control-touch md:h-control-lg px-3 rounded-mk-sm text-body cursor-pointer data-[selected=true]:bg-ink-1"
                    >
                      <span className="flex-1 truncate">{o.label}</span>
                      {o.hint && <span className="text-micro text-ink-7 num">{o.hint}</span>}
                      {value === o.value && (
                        <Icon name="check" size={14} className="shrink-0 text-ink-11" />
                      )}
                    </Command.Item>
                  ))}
                </>
              )}
            </Command.List>
          </Command>
        </RadixPopover.Content>
      </RadixPopover.Portal>
    </RadixPopover.Root>
  )
}
