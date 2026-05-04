'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'

const links = [
  { href: '/os', label: 'OS' },
  { href: '/dashboard', label: 'Dashboard' },
  { href: '/clientes', label: 'Clientes' },
  { href: '/configuracoes', label: 'Config' },
]

export function BottomNav() {
  const pathname = usePathname()

  return (
    <nav className="fixed bottom-0 left-0 right-0 bg-gunmetal border-t border-white/10 flex flex-row justify-around items-center h-16 z-50">
      {links.map(({ href, label }) => {
        const active = pathname === href || pathname.startsWith(href + '/')
        return (
          <Link
            key={href}
            href={href}
            className={`flex flex-col items-center justify-center text-xs h-full min-w-[60px] ${active ? 'text-yellow font-semibold' : 'text-offwhite/70'}`}
          >
            {label}
          </Link>
        )
      })}
    </nav>
  )
}
