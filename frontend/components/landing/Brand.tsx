interface IconProps {
  size?: number
  color?: string
  accent?: string
  bg?: string
}

export function MecanikoIcon({ size = 36, color = '#1C1F23', accent = '#F2C94C', bg = 'transparent' }: IconProps) {
  const inkHole = bg === 'transparent' ? null : bg
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      {bg !== 'transparent' && <circle cx="32" cy="32" r="30" fill={bg} />}
      <circle cx="32" cy="32" r="25" stroke={color} strokeWidth="2.4" fill="none" />
      <rect x="25.5" y="14" width="13" height="14" rx="3.5" fill={color} />
      <circle cx="32" cy="20" r="2.4" fill={inkHole || '#FAF9F5'} />
      <rect x="30.4" y="27" width="3.2" height="18" fill={color} />
      <rect x="33.6" y="38" width="3.6" height="2.6" fill={color} />
      <rect x="33.6" y="42.5" width="3" height="2.4" fill={color} />
      <path d="M 38 48 Q 46 47 47 40" stroke={accent} strokeWidth="2.6" fill="none" strokeLinecap="round" />
    </svg>
  )
}

interface WordmarkProps {
  color?: string
  accent?: string
  size?: number
}

export function MecanikoWordmark({ color = '#1C1F23', accent = '#E5B935', size = 22 }: WordmarkProps) {
  return (
    <span style={{ fontFamily: 'Inter, sans-serif', fontWeight: 700, fontSize: size, letterSpacing: '-0.018em', color, lineHeight: 1 }}>
      mecani<span style={{ color: accent }}>k</span>o
    </span>
  )
}

interface LockupProps {
  color?: string
  accent?: string
  iconSize?: number
  wordSize?: number
}

export function MecanikoLockup({ color = '#1C1F23', accent = '#E5B935', iconSize = 32, wordSize = 22 }: LockupProps) {
  const iconAccent = color === '#1C1F23' || color === 'var(--gunmetal)' ? '#E5B935' : '#F2C94C'
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 10 }}>
      <MecanikoIcon size={iconSize} color={color} accent={iconAccent} />
      <MecanikoWordmark color={color} accent={accent} size={wordSize} />
    </span>
  )
}
