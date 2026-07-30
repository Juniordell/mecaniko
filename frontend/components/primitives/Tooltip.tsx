'use client'

import * as RadixTooltip from '@radix-ui/react-tooltip'
import type { ReactNode } from 'react'

/** Mount once at the app root (see app/(app)/layout.tsx). */
export function TooltipProvider({ children }: { children: ReactNode }) {
  return <RadixTooltip.Provider delayDuration={300}>{children}</RadixTooltip.Provider>
}

interface TooltipProps {
  content: ReactNode
  /** Trigger element — rendered asChild, so pass a real control. */
  children: ReactNode
  side?: 'top' | 'right' | 'bottom' | 'left'
}

/**
 * Accessible tooltip (hover AND keyboard focus) — replaces `title=`
 * attributes, which never show for touch or keyboard users. Content
 * must be supplementary: never put the only label for a control here.
 */
export function Tooltip({ content, children, side = 'top' }: TooltipProps) {
  return (
    <RadixTooltip.Root>
      <RadixTooltip.Trigger asChild>{children}</RadixTooltip.Trigger>
      <RadixTooltip.Portal>
        <RadixTooltip.Content
          side={side}
          sideOffset={5}
          className="z-popover bg-ink-12 text-white text-micro px-2 py-1 rounded-mk-sm select-none"
        >
          {content}
        </RadixTooltip.Content>
      </RadixTooltip.Portal>
    </RadixTooltip.Root>
  )
}
