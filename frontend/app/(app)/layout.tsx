'use client'

import { useEffect } from 'react'
import { useRouter, usePathname } from 'next/navigation'
import Link from 'next/link'
import { BottomNav } from '@/components/layout/BottomNav'
import { Sidebar } from '@/components/layout/Sidebar'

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
    <div className="min-h-screen bg-bg">
      {/* Desktop layout */}
      <div className="hidden md:grid" style={{ gridTemplateColumns: '240px 1fr', minHeight: '100vh' }}>
        <Sidebar pathname={pathname} onLogout={handleLogout} />
        <div className="flex flex-col min-w-0">
          {/* Topbar */}
          <div className="h-14 bg-surface border-b border-line flex items-center justify-between px-7">
            <div className="flex items-center gap-2 w-72 px-3 py-1.5 border border-line bg-bg rounded-md text-mute text-[13px]">
              <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                <circle cx="6" cy="6" r="4" stroke="currentColor" strokeWidth="1.4"/>
                <line x1="9.2" y1="9.2" x2="12" y2="12" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round"/>
              </svg>
              <span>Buscar OS, cliente, placa…</span>
            </div>
            <Link href="/os/novo" className="flex items-center gap-1.5 h-9 px-3.5 bg-gunmetal text-white text-[13px] font-semibold rounded-md hover:bg-black transition-colors">
              <svg width="14" height="14" viewBox="0 0 16 16" fill="none">
                <line x1="8" y1="3" x2="8" y2="13" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round"/>
                <line x1="3" y1="8" x2="13" y2="8" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round"/>
              </svg>
              Nova OS
            </Link>
          </div>
          <main className="flex-1">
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
