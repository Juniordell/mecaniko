'use client'

import * as DropdownMenu from '@radix-ui/react-dropdown-menu'
import type { ReactNode } from 'react'
import { Icon, type IconName } from './Icon'

export type MenuItem =
  | 'separator'
  | {
      label: ReactNode
      icon?: IconName
      onSelect: () => void
      /** 'danger' renders the destructive treatment (red text/hover). */
      tone?: 'danger'
      disabled?: boolean
    }

interface MenuProps {
  /** Trigger element — rendered asChild, so pass a real button. */
  trigger: ReactNode
  items: MenuItem[]
  align?: 'start' | 'end'
}

const ITEM_BASE =
  'flex items-center gap-2 h-control px-3 text-body rounded-mk-sm ' +
  'cursor-pointer select-none outline-none ' +
  'data-[disabled]:opacity-50 data-[disabled]:pointer-events-none'

/**
 * Canonical dropdown menu — Radix behavior (focus, typeahead, Escape,
 * outside-click, full keyboard), our skin. Replaces the hand-rolled
 * absolute-div popovers (Sidebar) and future row-action menus.
 */
export function Menu({ trigger, items, align = 'end' }: MenuProps) {
  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger asChild>{trigger}</DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content
          align={align}
          sideOffset={6}
          className="z-popover min-w-[180px] bg-surface border border-line rounded-mk-md shadow-mk-md p-1"
        >
          {items.map((item, i) =>
            item === 'separator' ? (
              <DropdownMenu.Separator key={`sep-${i}`} className="my-1 h-px bg-line-soft" />
            ) : (
              <DropdownMenu.Item
                key={`item-${i}`}
                disabled={item.disabled}
                onSelect={item.onSelect}
                className={
                  item.tone === 'danger'
                    ? `${ITEM_BASE} text-red-deep data-[highlighted]:bg-red-soft`
                    : `${ITEM_BASE} text-ink-10 data-[highlighted]:bg-ink-1 data-[highlighted]:text-ink-12`
                }
              >
                {item.icon && <Icon name={item.icon} size={14} className="shrink-0" />}
                {item.label}
              </DropdownMenu.Item>
            ),
          )}
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  )
}
