'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useMe } from '@/lib/cache'

const OsIcon = ({ active }: { active: boolean }) => (
  <svg
    width="22"
    height="22"
    viewBox="0 0 16 16"
    fill="none"
    className={active ? 'text-ink-12' : 'text-ink-7'}
  >
    <rect x="2.5" y="3" width="11" height="10" rx="2" stroke="currentColor" strokeWidth="1.4" />
    <rect
      x="2.5"
      y="3"
      width="11"
      height="3"
      rx="1.5"
      fill="currentColor"
      fillOpacity={active ? '0.18' : '0.10'}
    />
    <path d="M5 8.5h6M5 11h4" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
  </svg>
)
const DashIcon = ({ active }: { active: boolean }) => (
  <svg
    width="22"
    height="22"
    viewBox="0 0 16 16"
    fill="none"
    className={active ? 'text-ink-12' : 'text-ink-7'}
  >
    <path
      d="M2 13.5V9l3-1.5L8 10l3-3.5 3 1V13.5"
      stroke="currentColor"
      strokeWidth="1.4"
      strokeLinejoin="round"
      strokeLinecap="round"
    />
    <circle cx="5" cy="7.5" r="1.2" fill="currentColor" />
    <circle cx="8" cy="10" r="1.2" fill="currentColor" />
    <circle cx="11" cy="6.5" r="1.2" fill="currentColor" />
  </svg>
)
const ClienteIcon = ({ active }: { active: boolean }) => (
  <svg
    width="22"
    height="22"
    viewBox="0 0 16 16"
    fill="none"
    className={active ? 'text-ink-12' : 'text-ink-7'}
  >
    <circle cx="8" cy="6" r="2.5" stroke="currentColor" strokeWidth="1.4" />
    <path
      d="M3 13.5c0-2.3 2.2-4 5-4s5 1.7 5 4"
      stroke="currentColor"
      strokeWidth="1.4"
      strokeLinecap="round"
    />
  </svg>
)
const PedidosIcon = ({ active }: { active: boolean }) => (
  <svg
    width="22"
    height="22"
    viewBox="0 0 16 16"
    fill="none"
    className={active ? 'text-ink-12' : 'text-ink-7'}
  >
    <path
      d="M2.5 5L8 2l5.5 3v6L8 14 2.5 11V5z"
      stroke="currentColor"
      strokeWidth="1.4"
      strokeLinejoin="round"
    />
    <path d="M2.5 5L8 8m0 0l5.5-3M8 8v6" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" />
  </svg>
)
const PlusIcon = () => (
  <svg width="20" height="20" viewBox="0 0 14 14" fill="none">
    <line x1="7" y1="2.5" x2="7" y2="11.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    <line x1="2.5" y1="7" x2="11.5" y2="7" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
  </svg>
)
const CfgIcon = ({ active }: { active: boolean }) => (
  <svg
    width="22"
    height="22"
    viewBox="0 0 16 16"
    fill="none"
    className={active ? 'text-ink-12' : 'text-ink-7'}
  >
    <circle cx="8" cy="8" r="2" stroke="currentColor" strokeWidth="1.4" />
    <path
      d="M8 1.5v1.8M8 12.7v1.8M14.5 8h-1.8M3.3 8H1.5"
      stroke="currentColor"
      strokeWidth="1.4"
      strokeLinecap="round"
    />
  </svg>
)

const AgendaIcon = ({ active }: { active: boolean }) => (
  <svg
    width="22"
    height="22"
    viewBox="0 0 16 16"
    fill="none"
    className={active ? 'text-ink-12' : 'text-ink-7'}
  >
    <rect x="2" y="3" width="12" height="11" rx="1.4" stroke="currentColor" strokeWidth="1.4" />
    <line x1="2" y1="6" x2="14" y2="6" stroke="currentColor" strokeWidth="1.4" />
    <line x1="5" y1="1.5" x2="5" y2="4" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
    <line x1="11" y1="1.5" x2="11" y2="4" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
  </svg>
)
const CaixaIcon = ({ active }: { active: boolean }) => (
  <svg
    width="22"
    height="22"
    viewBox="0 0 16 16"
    fill="none"
    className={active ? 'text-ink-12' : 'text-ink-7'}
  >
    <rect x="2" y="4" width="12" height="9" rx="1.5" stroke="currentColor" strokeWidth="1.4" />
    <path d="M2 7h12" stroke="currentColor" strokeWidth="1.4" />
    <circle cx="8" cy="10" r="1.5" stroke="currentColor" strokeWidth="1.4" />
  </svg>
)

type Role = 'admin' | 'gerente' | 'mecanico' | 'recepcao'

const ALL_LINKS = {
  os:           { href: '/os',        label: 'Workflow',  Icon: OsIcon },
  agenda:       { href: '/agenda',    label: 'Agenda',    Icon: AgendaIcon },
  pedidos:      { href: '/pedidos',   label: 'Pedidos',   Icon: PedidosIcon },
  caixa:        { href: '/caixa',     label: 'Caixa',     Icon: CaixaIcon },
  dashboard:    { href: '/dashboard', label: 'Dashboard', Icon: DashIcon },
  clientes:     { href: '/clientes',  label: 'Clientes',  Icon: ClienteIcon },
  configuracoes:{ href: '/configuracoes', label: 'Config', Icon: CfgIcon },
} as const

// 5 slots tops, ordered by daily-use frequency per role.
const LINKS_BY_ROLE: Record<Role, Array<keyof typeof ALL_LINKS>> = {
  admin:    ['os', 'agenda', 'caixa', 'dashboard', 'configuracoes'],
  gerente:  ['os', 'agenda', 'caixa', 'dashboard', 'pedidos'],
  recepcao: ['os', 'agenda', 'pedidos', 'clientes', 'configuracoes'],
  mecanico: ['os', 'agenda', 'pedidos'],
}

export function BottomNav() {
  const pathname = usePathname()
  const { data: me } = useMe()
  const role = (me?.user_role ?? 'admin') as Role
  const links = LINKS_BY_ROLE[role].map((k) => ALL_LINKS[k])

  return (
    <>
      {/* Floating action button — Nova OS */}
      <Link
        href="/os/novo"
        className="fixed right-4 z-50 flex items-center justify-center w-14 h-14 bg-accent text-ink-12 rounded-full shadow-mk-lg hover:bg-accent-bright transition-colors border border-accent-deep/15"
        style={{ bottom: 'calc(80px + env(safe-area-inset-bottom))' }}
        aria-label="Nova OS"
      >
        <PlusIcon />
      </Link>

      <nav className="fixed bottom-0 left-0 right-0 bg-surface/95 backdrop-blur border-t border-line flex flex-row justify-around items-stretch h-16 z-40 px-1 pb-[env(safe-area-inset-bottom)]">
        {links.map(({ href, label, Icon }) => {
          const active = pathname === href || pathname.startsWith(href + '/')
          return (
            <Link
              key={href}
              href={href}
              className="flex flex-col items-center justify-center gap-0.5 flex-1 min-w-0 max-w-20 relative"
            >
              {active && (
                <span className="absolute top-0 left-1/2 -translate-x-1/2 w-8 h-0.5 bg-ink-12 rounded-b-full" />
              )}
              <Icon active={active} />
              <span
                className={`text-meta font-medium leading-tight ${
                  active ? 'text-ink-12' : 'text-ink-7'
                }`}
              >
                {label}
              </span>
            </Link>
          )
        })}
      </nav>
    </>
  )
}
