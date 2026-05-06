'use client'

import Link from 'next/link'
import { MecanikoLockup } from '@/components/landing/Brand'

const OsIcon = () => (
  <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
    <rect x="2.5" y="2" width="11" height="12" rx="1.5" stroke="currentColor" strokeWidth="1.4"/>
    <line x1="5" y1="6" x2="11" y2="6" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round"/>
    <line x1="5" y1="9" x2="11" y2="9" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round"/>
    <line x1="5" y1="12" x2="9" y2="12" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round"/>
  </svg>
)
const DashIcon = () => (
  <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
    <rect x="2" y="2" width="5" height="6" rx="1" stroke="currentColor" strokeWidth="1.4"/>
    <rect x="9" y="2" width="5" height="9" rx="1" stroke="currentColor" strokeWidth="1.4"/>
    <rect x="2" y="10" width="5" height="4" rx="1" stroke="currentColor" strokeWidth="1.4"/>
    <rect x="9" y="13" width="5" height="1" rx="0.5" stroke="currentColor" strokeWidth="1.4"/>
  </svg>
)
const ClienteIcon = () => (
  <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
    <circle cx="8" cy="6" r="2.5" stroke="currentColor" strokeWidth="1.4"/>
    <path d="M3 14c0-2.5 2.2-4.5 5-4.5s5 2 5 4.5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round"/>
  </svg>
)
const CfgIcon = () => (
  <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
    <circle cx="8" cy="8" r="2" stroke="currentColor" strokeWidth="1.4"/>
    <path d="M8 1.5v2M8 12.5v2M14.5 8h-2M3.5 8h-2M12.6 3.4l-1.4 1.4M4.8 11.2l-1.4 1.4M12.6 12.6l-1.4-1.4M4.8 4.8L3.4 3.4" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round"/>
  </svg>
)
const PedidosIcon = () => (
  <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
    <path d="M2.5 4.5h11l-1 8.5a1 1 0 0 1-1 .9H4.5a1 1 0 0 1-1-.9l-1-8.5z" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round"/>
    <path d="M5.5 6.5V4.5a2.5 2.5 0 0 1 5 0v2" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round"/>
  </svg>
)

const navLinks = [
  { href: '/os', label: 'Ordens de Serviço', icon: <OsIcon /> },
  { href: '/dashboard', label: 'Dashboard', icon: <DashIcon /> },
  { href: '/clientes', label: 'Clientes', icon: <ClienteIcon /> },
  { href: '/pedidos', label: 'Pedidos', icon: <PedidosIcon /> },
  { href: '/configuracoes', label: 'Configurações', icon: <CfgIcon /> },
]

interface SidebarProps {
  pathname: string
  onLogout: () => void
}

export function Sidebar({ pathname, onLogout }: SidebarProps) {
  return (
    <aside className="h-full bg-surface border-r border-line flex flex-col px-4 py-5 gap-1">
      <div className="px-2 pb-6 border-b border-line-soft mb-4">
        <MecanikoLockup iconSize={28} wordSize={18} />
      </div>

      <nav className="flex flex-col gap-0.5 flex-1">
        {navLinks.map(({ href, label, icon }) => {
          const active = pathname === href || pathname.startsWith(href + '/')
          return (
            <Link
              key={href}
              href={href}
              className={`flex items-center gap-2.5 px-2.5 py-2 text-[13px] font-medium rounded-md transition-all ${
                active
                  ? 'bg-gunmetal text-white'
                  : 'text-body hover:bg-surface-2 hover:text-gunmetal'
              }`}
            >
              {icon}
              {label}
            </Link>
          )
        })}
      </nav>

      <div className="border-t border-line-soft pt-3 flex items-center gap-2.5 px-2">
        <div className="w-8 h-8 rounded-full bg-gunmetal text-white flex items-center justify-center text-xs font-semibold flex-shrink-0">
          JZ
        </div>
        <div className="flex-1 min-w-0">
          <div className="text-[13px] font-semibold text-gunmetal truncate">Minha Oficina</div>
          <button
            onClick={onLogout}
            className="text-[11px] text-mute hover:text-gunmetal transition-colors"
          >
            Sair
          </button>
        </div>
      </div>
    </aside>
  )
}
