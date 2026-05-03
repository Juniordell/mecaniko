'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { BottomNav } from '@/components/layout/BottomNav'

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter()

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
    <div className="min-h-screen bg-gunmetal text-offwhite pb-20">
      <header className="flex justify-end px-4 py-2">
        <button
          onClick={handleLogout}
          className="text-sm text-offwhite/60 hover:text-offwhite transition"
        >
          Sair
        </button>
      </header>
      {children}
      <BottomNav />
    </div>
  )
}
