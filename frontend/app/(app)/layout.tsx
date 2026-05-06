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
      <div className="hidden md:grid h-full" style={{ gridTemplateColumns: '240px 1fr' }}>
        <Sidebar pathname={pathname} onLogout={handleLogout} />
        <div className="min-w-0 h-full">
          {/* Topbar — sits at top, never scrolls */}
          <div className="h-14 bg-surface border-b border-line flex items-center justify-between px-7 gap-4">
            <CommandSearch />
            <div className="flex items-center gap-2">
              <NotificationBell />
              <Link href="/os/novo" className="flex items-center gap-1.5 h-9 px-3.5 bg-gunmetal text-white text-[13px] font-semibold rounded-md hover:bg-black transition-colors">
                <svg width="14" height="14" viewBox="0 0 16 16" fill="none">
                  <line x1="8" y1="3" x2="8" y2="13" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
                  <line x1="3" y1="8" x2="13" y2="8" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
                </svg>
                Nova OS
              </Link>
            </div>
          </div>
          {/* Content area — exactly viewport-minus-topbar tall, only this scrolls */}
          <main className="h-[calc(100vh-3.5rem)] overflow-y-auto">
            {children}
          </main>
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
