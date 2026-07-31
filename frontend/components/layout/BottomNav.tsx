'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Icon, type IconName } from '@/components/primitives/Icon'
import { useMe } from '@/lib/cache'

type Role = 'admin' | 'gerente' | 'mecanico' | 'recepcao'

const ALL_LINKS: Record<string, { href: string; label: string; icon: IconName }> = {
  os:            { href: '/os',            label: 'Ordens',        icon: 'clipboard' },
  agenda:        { href: '/agenda',        label: 'Agenda',        icon: 'calendar' },
  pedidos:       { href: '/pedidos',       label: 'Pedidos',       icon: 'shopping-cart' },
  caixa:         { href: '/caixa',         label: 'Caixa',         icon: 'banknote' },
  dashboard:     { href: '/dashboard',     label: 'Dashboard',     icon: 'chart' },
  clientes:      { href: '/clientes',      label: 'Clientes',      icon: 'users' },
  configuracoes: { href: '/configuracoes', label: 'Configurações', icon: 'settings' },
}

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
        <Icon name="plus" size={20} strokeWidth={2} />
      </Link>

      <nav className="fixed bottom-0 left-0 right-0 bg-surface/95 backdrop-blur border-t border-line flex flex-row justify-around items-stretch h-16 z-40 px-1 pb-[env(safe-area-inset-bottom)]">
        {links.map(({ href, label, icon }) => {
          const active = pathname === href || pathname.startsWith(href + '/')
          return (
            <Link
              key={href}
              href={href}
              aria-current={active ? 'page' : undefined}
              className="flex flex-col items-center justify-center gap-0.5 flex-1 min-w-0 max-w-20 relative"
            >
              {active && (
                <span className="absolute top-0 left-1/2 -translate-x-1/2 w-8 h-0.5 bg-ink-12 rounded-b-full" />
              )}
              <Icon
                name={icon}
                size={20}
                strokeWidth={active ? 2 : 1.75}
                className={active ? 'text-ink-12' : 'text-ink-7'}
              />
              <span
                className={`text-meta font-medium leading-tight truncate max-w-full ${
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
