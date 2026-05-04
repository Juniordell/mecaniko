'use client'

import { useEffect } from 'react'
import { useRouter, usePathname } from 'next/navigation'
import { BottomNav } from '@/components/layout/BottomNav'

const ROOT_PATHS = ['/os', '/dashboard', '/clientes', '/configuracoes']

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

  const isRoot = ROOT_PATHS.some((p) => pathname === p)

  return (
    <div className="min-h-screen bg-gunmetal text-offwhite pb-20">
      <header className="flex items-center justify-between px-4 py-3 border-b border-white/5">
        {isRoot ? (
          <span />
        ) : (
          <button
            onClick={() => router.back()}
            className="text-sm text-offwhite/60 active:text-offwhite flex items-center gap-1"
          >
            ← Voltar
          </button>
        )}
        <button
          onClick={handleLogout}
          className="text-sm text-offwhite/60 active:text-offwhite"
        >
          Sair
        </button>
      </header>
      {children}
      <BottomNav />
    </div>
  )
}
