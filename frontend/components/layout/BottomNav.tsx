'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'

const OsIcon = ({ active }: { active: boolean }) => (
  <svg width="20" height="20" viewBox="0 0 16 16" fill="none" className={active ? 'text-gunmetal' : 'text-mute'}>
    <rect x="2.5" y="2" width="11" height="12" rx="1.5" stroke="currentColor" strokeWidth="1.4"/>
    <line x1="5" y1="6" x2="11" y2="6" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round"/>
    <line x1="5" y1="9" x2="11" y2="9" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round"/>
    <line x1="5" y1="12" x2="9" y2="12" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round"/>
  </svg>
)
const DashIcon = ({ active }: { active: boolean }) => (
  <svg width="20" height="20" viewBox="0 0 16 16" fill="none" className={active ? 'text-gunmetal' : 'text-mute'}>
    <rect x="2" y="2" width="5" height="6" rx="1" stroke="currentColor" strokeWidth="1.4"/>
    <rect x="9" y="2" width="5" height="9" rx="1" stroke="currentColor" strokeWidth="1.4"/>
    <rect x="2" y="10" width="5" height="4" rx="1" stroke="currentColor" strokeWidth="1.4"/>
  </svg>
)
const ClienteIcon = ({ active }: { active: boolean }) => (
  <svg width="20" height="20" viewBox="0 0 16 16" fill="none" className={active ? 'text-gunmetal' : 'text-mute'}>
    <circle cx="8" cy="6" r="2.5" stroke="currentColor" strokeWidth="1.4"/>
    <path d="M3 14c0-2.5 2.2-4.5 5-4.5s5 2 5 4.5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round"/>
  </svg>
)
const CfgIcon = ({ active }: { active: boolean }) => (
  <svg width="20" height="20" viewBox="0 0 16 16" fill="none" className={active ? 'text-gunmetal' : 'text-mute'}>
    <circle cx="8" cy="8" r="2" stroke="currentColor" strokeWidth="1.4"/>
    <path d="M8 1.5v2M8 12.5v2M14.5 8h-2M3.5 8h-2" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round"/>
  </svg>
)
const PedidosIcon = ({ active }: { active: boolean }) => (
  <svg width="20" height="20" viewBox="0 0 16 16" fill="none" className={active ? 'text-gunmetal' : 'text-mute'}>
    <path d="M2.5 4.5h11l-1 8.5a1 1 0 0 1-1 .9H4.5a1 1 0 0 1-1-.9l-1-8.5z" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round"/>
    <path d="M5.5 6.5V4.5a2.5 2.5 0 0 1 5 0v2" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round"/>
  </svg>
)

const links = [
  { href: '/os', label: 'OS', Icon: OsIcon },
  { href: '/dashboard', label: 'Dashboard', Icon: DashIcon },
  { href: '/pedidos', label: 'Pedidos', Icon: PedidosIcon },
  { href: '/clientes', label: 'Clientes', Icon: ClienteIcon },
  { href: '/configuracoes', label: 'Config', Icon: CfgIcon },
]

export function BottomNav() {
  const pathname = usePathname()

  return (
    <nav className="fixed bottom-0 left-0 right-0 bg-surface border-t border-line flex flex-row justify-around items-center h-16 z-50">
      {links.map(({ href, label, Icon }) => {
        const active = pathname === href || pathname.startsWith(href + '/')
        return (
          <Link
            key={href}
            href={href}
            className="flex flex-col items-center justify-center gap-1 h-full min-w-[60px]"
          >
            <Icon active={active} />
            <span className={`text-[10px] font-medium ${active ? 'text-gunmetal' : 'text-mute'}`}>
              {label}
            </span>
          </Link>
        )
      })}
    </nav>
  )
}
