'use client'

import type { ReactNode } from 'react'
import { tv } from 'tailwind-variants'
import type { Tone } from './tone'

/**
 * Generic tone-based tag/badge — the component face of the `.tag` CSS
 * family. First tailwind-variants primitive: the tone→class map lives
 * HERE, typed against `Tone`, instead of being re-derived per page as
 * raw `className="tag tag--blue"` strings.
 *
 * OS status pills keep using `<StatusBadge>` (they carry the status
 * dot); everything else uses this.
 */
const tag = tv({
  base: 'tag',
  variants: {
    tone: {
      neutral: 'tag--mute',
      info: 'tag--blue',
      success: 'tag--green',
      warn: 'tag--amber',
      danger: 'tag--red',
      violet: 'tag--violet',
      orange: 'tag--orange',
    },
  },
  defaultVariants: { tone: 'neutral' },
})

export type TagTone = Tone | 'violet' | 'orange'

interface TagProps {
  tone?: TagTone
  children: ReactNode
  className?: string
}

export function Tag({ tone = 'neutral', children, className }: TagProps) {
  return <span className={tag({ tone, className })}>{children}</span>
}
