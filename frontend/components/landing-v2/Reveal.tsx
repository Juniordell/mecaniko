'use client'

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { useInView } from '@/hooks/useInView'

interface RevealV2Props {
  children: ReactNode
  className?: string
  delay?: number
  style?: CSSProperties
  as?: 'div' | 'section' | 'header' | 'span'
}

/** v2 reveal — same safe-by-default model as v1 but with longer easing. */
export function RevealV2({
  children,
  className = '',
  delay,
  style,
  as = 'div',
}: RevealV2Props) {
  const [ref, seen] = useInView<HTMLDivElement>('-60px')
  const [armed, setArmed] = useState(false)
  const seenRef = useRef(seen)
  seenRef.current = seen

  useEffect(() => {
    const r = requestAnimationFrame(() => {
      if (!seenRef.current) setArmed(true)
    })
    return () => cancelAnimationFrame(r)
  }, [])

  const cls = [
    'v2-reveal',
    armed ? 'is-armed' : '',
    armed && seen ? 'is-in' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ')

  const finalStyle: CSSProperties | undefined =
    delay !== undefined ? { ...style, transitionDelay: `${delay}ms` } : style

  const Tag = as
  return (
    <Tag ref={ref as never} className={cls} style={finalStyle}>
      {children}
    </Tag>
  )
}
