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
          <div
            style={{
              height: 52,
              background: 'var(--surface)',
              borderBottom: '1px solid var(--line)',
              display: 'flex',
              alignItems: 'center',
              padding: '0 18px',
              gap: 12,
            }}
          >
            <CommandSearch />
            <div style={{ flex: 1 }} />
            <NotificationBell />
            <div style={{ width: 1, height: 22, background: 'var(--line)', margin: '0 4px' }} />
            <Link href="/os/novo" className="btn btn--primary btn--sm">
              <svg width="12" height="12" viewBox="0 0 14 14" fill="none">
                <line x1="7" y1="2.5" x2="7" y2="11.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
                <line x1="2.5" y1="7" x2="11.5" y2="7" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
              </svg>
              Nova OS
              <span className="btn__kbd">N</span>
            </Link>
          </div>
          {/* Content area — only this scrolls */}
          <main
            style={{
              height: 'calc(100vh - 52px)',
              overflowY: 'auto',
              background: 'var(--bg)',
            }}
          >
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
