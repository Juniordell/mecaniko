'use client'

import * as RadixPopover from '@radix-ui/react-popover'
import type { ReactNode } from 'react'

interface PopoverProps {
  /** Trigger element — rendered asChild, so pass a real button. */
  trigger: ReactNode
  children: ReactNode
  align?: 'start' | 'center' | 'end'
  sideOffset?: number
  className?: string
  /** Controlled mode (e.g. close-on-select flows). Omit for uncontrolled. */
  open?: boolean
  onOpenChange?: (open: boolean) => void
}

/**
 * Canonical popover panel (Radix behavior, our skin). For rich anchored
 * content — filter panels, hint cards. Menus use `<Menu>`; searchable
 * selection uses `<Combobox>`.
 */
export function Popover({
  trigger,
  children,
  align = 'center',
  sideOffset = 6,
  className = '',
  open,
  onOpenChange,
}: PopoverProps) {
  return (
    <RadixPopover.Root open={open} onOpenChange={onOpenChange}>
      <RadixPopover.Trigger asChild>{trigger}</RadixPopover.Trigger>
      <RadixPopover.Portal>
        <RadixPopover.Content
          align={align}
          sideOffset={sideOffset}
          className={`z-popover bg-surface border border-line rounded-mk-md shadow-mk-md p-3 ${className}`.trim()}
        >
          {children}
        </RadixPopover.Content>
      </RadixPopover.Portal>
    </RadixPopover.Root>
  )
}
