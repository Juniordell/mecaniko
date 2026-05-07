'use client'

import { useEffect, useState } from 'react'
import { useRouter, usePathname } from 'next/navigation'
import Link from 'next/link'
import { BottomNav } from '@/components/layout/BottomNav'
import { Sidebar } from '@/components/layout/Sidebar'
import { CommandSearch } from '@/components/layout/CommandSearch'
import { NotificationBell } from '@/components/layout/NotificationBell'
import {
  getMe,
  getOSList,
  getClientes,
  getAllPedidos,
  type OficinaMeResponse,
} from '@/lib/api'
import { useHealth, type HealthState } from '@/hooks/useHealth'

const PAGE_LABELS: Record<string, string> = {
  os: 'Workflow',
  dashboard: 'Dashboard',
  clientes: 'Clientes',
  pedidos: 'Pedidos',
  caixa: 'Caixa',
  notas: 'Notas e recibos',
  configuracoes: 'Configurações',
}

const HEALTH_LABEL: Record<HealthState, string> = {
  unknown: 'Conectando…',
  ok: 'Sincronizado',
  degraded: 'Sincronização lenta',
  offline: 'Sem conexão',
}

function DesktopCrumb({
  pathname,
  workshopName,
  health,
}: {
  pathname: string
  workshopName: string
  health: HealthState
}) {
  const seg = pathname.split('/').filter(Boolean)[0] ?? 'os'
  const label = PAGE_LABELS[seg] ?? 'Workflow'
  const chipClass =
    health === 'ok'
      ? 'crumb__chip'
      : health === 'unknown'
      ? 'crumb__chip crumb__chip--mute'
      : 'crumb__chip crumb__chip--warn'
  return (
    <div className="crumb" style={{ minWidth: 0, flexShrink: 0 }}>
      <span style={{ color: 'var(--ink-7)' }}>{workshopName}</span>
      <span className="crumb__sep">/</span>
      <span className="crumb__cur">{label}</span>
      <span className={chipClass}>{HEALTH_LABEL[health]}</span>
    </div>
  )
}

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter()
  const pathname = usePathname()
  const [me, setMe] = useState<OficinaMeResponse | null>(null)
  const [counts, setCounts] = useState<{ os?: number; pedidos?: number; clientes?: number }>({})
  const { state: healthState } = useHealth()

  useEffect(() => {
    if (typeof window === 'undefined') return
    if (!localStorage.getItem('mecaniko_api_key')) {
      router.push('/login')
      return
    }
    getMe()
      .then(setMe)
      .catch(() => { /* keep placeholder */ })

    Promise.all([
      getOSList().catch(() => []),
      getClientes().catch(() => []),
      getAllPedidos(true).catch(() => []),
    ]).then(([os, clientes, pedidos]) => {
      const openOs = os.filter((o) =>
        o.status === 'rascunho' ||
        o.status === 'em_andamento' ||
        o.status === 'aguardando_aprovacao' ||
        o.status === 'aprovada',
      ).length
      const openPedidos = pedidos.filter((p) =>
        p.status === 'aguardando_envio_manual' || p.status === 'enviado_whatsapp',
      ).length
      setCounts({ os: openOs, pedidos: openPedidos, clientes: clientes.length })
    })
  }, [router])

  function handleLogout() {
    localStorage.removeItem('mecaniko_api_key')
    router.push('/login')
  }

  const workshopName = me?.nome ?? 'Oficina'

  return (
    <div className="bg-bg md:h-screen md:overflow-hidden">
      {/* Desktop layout */}
      <div className="hidden md:grid h-full" style={{ gridTemplateColumns: '248px 1fr' }}>
        <Sidebar
          pathname={pathname}
          onLogout={handleLogout}
          workshopName={workshopName}
          counts={counts}
        />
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
            <DesktopCrumb pathname={pathname} workshopName={workshopName} health={healthState} />
            <CommandSearch />
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <button className="icon-btn" title="Agenda">
                <svg width="15" height="15" viewBox="0 0 14 14" fill="none">
                  <rect x="1.8" y="2.8" width="10.4" height="9.4" rx="1.2" stroke="currentColor" strokeWidth="1.4"/>
                  <line x1="1.8" y1="5.5" x2="12.2" y2="5.5" stroke="currentColor" strokeWidth="1.4"/>
                  <line x1="4.5" y1="1.5" x2="4.5" y2="3.8" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round"/>
                  <line x1="9.5" y1="1.5" x2="9.5" y2="3.8" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round"/>
                </svg>
              </button>
              <NotificationBell />
              <div style={{ width: 1, height: 22, background: 'var(--line)', margin: '0 4px' }} />
              <button className="btn btn--ghost btn--sm" type="button">
                <svg width="13" height="13" viewBox="0 0 14 14" fill="none">
                  <path d="M7 1.5C3.7 1.5 1 4.2 1 7.5c0 1.2.4 2.3 1 3.3L1 13.5l2.8-1c1 .5 2.1.8 3.2.8 3.3 0 6-2.7 6-6S10.3 1.5 7 1.5z" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round"/>
                </svg>
                WhatsApp
              </button>
              <Link href="/os/novo" className="btn btn--primary btn--sm">
                <svg width="12" height="12" viewBox="0 0 14 14" fill="none">
                  <line x1="7" y1="2.5" x2="7" y2="11.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
                  <line x1="2.5" y1="7" x2="11.5" y2="7" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
                </svg>
                Nova OS
                <span className="btn__kbd">N</span>
              </Link>
            </div>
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
