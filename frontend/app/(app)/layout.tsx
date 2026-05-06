'use client'

import { useEffect } from 'react'
import { useRouter, usePathname } from 'next/navigation'
import Link from 'next/link'
import { BottomNav } from '@/components/layout/BottomNav'
import { Sidebar } from '@/components/layout/Sidebar'
import { CommandSearch } from '@/components/layout/CommandSearch'
import { NotificationBell } from '@/components/layout/NotificationBell'

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter()
  const pathname = usePathname()

  useEffect(() => {
    if (!localStorage.getItem('mecaniko_api_key')) {
      router.push('/login')
    }
  }, [router])

  function handleLogout() {
    localStorage.removeItem('mecaniko_api_key')
    router.push('/login')
  }

  return (
    <div className="bg-bg md:h-screen md:overflow-hidden">
      {/* Desktop layout */}
      <div className="hidden md:grid h-full" style={{ gridTemplateColumns: '248px 1fr' }}>
        <Sidebar pathname={pathname} onLogout={handleLogout} />
        <div className="min-w-0 h-full">
          {/* Topbar — sits at top, never scrolls */}
          <div className="h-14 bg-surface border-b border-line flex items-center justify-between px-6 gap-4">
            <CommandSearch />
            <div className="flex items-center gap-2">
              <NotificationBell />
              <div className="w-px h-6 bg-line mx-1" />
              <Link
                href="/os/novo"
                className="flex items-center gap-1.5 h-8 px-3 bg-ink-12 text-white text-[12.5px] font-semibold rounded-mk-md hover:bg-ink-11 transition-colors"
              >
                <svg width="13" height="13" viewBox="0 0 14 14" fill="none">
                  <line
                    x1="7"
                    y1="2.5"
                    x2="7"
                    y2="11.5"
                    stroke="currentColor"
                    strokeWidth="1.6"
                    strokeLinecap="round"
                  />
                  <line
                    x1="2.5"
                    y1="7"
                    x2="11.5"
                    y2="7"
                    stroke="currentColor"
                    strokeWidth="1.6"
                    strokeLinecap="round"
                  />
                </svg>
                Nova OS
                <span className="text-[10px] text-white/55 px-1.5 py-px border border-white/15 rounded font-mono ml-0.5">
                  N
                </span>
              </Link>
            </div>
          </div>
          {/* Content area — only this scrolls */}
          <main className="h-[calc(100vh-3.5rem)] overflow-y-auto bg-bg">{children}</main>
        </div>
      </div>

      {/* Mobile layout */}
      <div className="md:hidden min-h-screen pb-16">
        {children}
        <BottomNav />
      </div>
    </div>
  )
}
