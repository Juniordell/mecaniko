'use client'

import { useEffect } from 'react'
import { useRouter, usePathname } from 'next/navigation'
import Link from 'next/link'
import { BottomNav } from '@/components/layout/BottomNav'
import { Sidebar } from '@/components/layout/Sidebar'
import {
  CommandSearch,
  CommandTrigger,
  openCommandPalette,
} from '@/components/layout/CommandSearch'
import { NotificationBell } from '@/components/layout/NotificationBell'
import { useAppTheme } from '@/components/layout/useAppTheme'
import { ToastProvider } from '@/components/primitives/Toast'
import { ConfirmProvider } from '@/components/primitives/Confirm'
import { TooltipProvider } from '@/components/primitives/Tooltip'
import { KeyboardHelp } from '@/components/layout/KeyboardHelp'
import { Icon } from '@/components/primitives/Icon'
import { useMe, useOSList, usePedidos, useChatUnread } from '@/lib/cache'
import { useHealth, type HealthState } from '@/hooks/useHealth'

const PAGE_LABELS: Record<string, string> = {
  os: 'Ordens de Serviço',
  chat: 'Conversas',
  dashboard: 'Dashboard',
  clientes: 'Clientes',
  pedidos: 'Pedidos',
  caixa: 'Caixa',
  estoque: 'Estoque',
  agenda: 'Agenda',
  notas: 'Notas e recibos',
  configuracoes: 'Configurações',
}

const HEALTH_LABEL: Record<HealthState, string> = {
  unknown: 'Conectando…',
  ok: 'Sincronizado',
  degraded: 'Lento',
  offline: 'Sem conexão',
}

// Second-segment labels for detail routes: /os/novo → "Nova OS";
// /os/[id] and /clientes/[id] → "Detalhes" (ids are opaque UUIDs —
// the page header carries the human identifier).
function detailLabel(seg0: string, seg1?: string): string | null {
  if (!seg1) return null
  if (seg0 === 'os' && seg1 === 'novo') return 'Nova OS'
  if (seg0 === 'os' || seg0 === 'clientes') return 'Detalhes'
  return null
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
  const segs = pathname.split('/').filter(Boolean)
  const seg0 = segs[0] ?? 'os'
  const label = PAGE_LABELS[seg0] ?? 'Ordens de Serviço'
  const detail = detailLabel(seg0, segs[1])
  // Severity is graded, not binary: slow (amber) is not the same story
  // as offline (red).
  const chipClass =
    health === 'ok'
      ? 'crumb__chip'
      : health === 'unknown'
      ? 'crumb__chip crumb__chip--mute'
      : health === 'degraded'
      ? 'crumb__chip crumb__chip--slow'
      : 'crumb__chip crumb__chip--warn'
  return (
    <div className="crumb shrink-0">
      <span className="text-ink-7">{workshopName}</span>
      <span className="crumb__sep">/</span>
      {detail ? (
        <>
          <Link href={`/${seg0}`} className="hover:text-ink-11 transition-colors">
            {label}
          </Link>
          <span className="crumb__sep">/</span>
          <span className="crumb__cur">{detail}</span>
        </>
      ) : (
        <span className="crumb__cur">{label}</span>
      )}
      <span className={chipClass}>{HEALTH_LABEL[health]}</span>
    </div>
  )
}

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter()
  const pathname = usePathname()
  const { state: healthState } = useHealth()

  // Theme — opt-in dark, scoped to the app shell via data-theme (see
  // useAppTheme + the dark block in globals.css).
  const { theme, toggleTheme } = useAppTheme()

  // Auth gate before any hook does its first fetch
  useEffect(() => {
    if (typeof window === 'undefined') return
    if (!localStorage.getItem('mecaniko_api_key')) {
      router.push('/login')
    }
  }, [router])

  // Shared cached fetches — every page component reuses these via SWR keys
  const { data: me } = useMe()
  const { data: os } = useOSList()
  const { data: pedidos } = usePedidos(true)
  const { data: chatUnread } = useChatUnread()

  const counts = {
    os: (os ?? []).filter((o) =>
      o.status === 'rascunho' ||
      o.status === 'em_andamento' ||
      o.status === 'aguardando_aprovacao' ||
      o.status === 'aprovada',
    ).length,
    pedidos: (pedidos ?? []).filter((p) =>
      p.status === 'aguardando_envio_manual' || p.status === 'enviado_whatsapp',
    ).length,
    chat: chatUnread?.total ?? 0,
  }

  function handleLogout() {
    localStorage.removeItem('mecaniko_api_key')
    localStorage.removeItem('mecaniko_active_oficina')
    router.push('/login')
  }

  const workshopName = me?.nome ?? 'Oficina'

  return (
    <ToastProvider>
    <ConfirmProvider>
    <TooltipProvider>
    <KeyboardHelp />
    <CommandSearch />
    <div className="app-shell" data-theme={theme}>
      {/* Desktop layout */}
      <div className="app-shell--desktop">
        <Sidebar
          pathname={pathname}
          onLogout={handleLogout}
          workshopName={workshopName}
          userName={me?.user_nome ?? null}
          userEmail={me?.user_email ?? null}
          counts={counts}
          role={me?.user_role}
        />
        <div className="app-workspace">
          {/* Topbar — sits at top, never scrolls */}
          <div className="app-topbar">
            <DesktopCrumb pathname={pathname} workshopName={workshopName} health={healthState} />
            <CommandTrigger />
            <div className="app-actions">
              <Link href="/agenda" className="icon-btn" aria-label="Abrir agenda">
                <Icon name="calendar" size={16} />
              </Link>
              <button
                type="button"
                className="icon-btn"
                aria-label={theme === 'dark' ? 'Tema claro' : 'Tema escuro'}
                onClick={toggleTheme}
              >
                <Icon name={theme === 'dark' ? 'sun' : 'moon'} size={16} />
              </button>
              <NotificationBell />
              <div className="app-actions__divider" />
              <Link href="/os/novo" className="btn btn--primary btn--sm">
                <Icon name="plus" size={12} strokeWidth={2} />
                Nova OS
              </Link>
            </div>
          </div>
          {/* Content area — only this scrolls */}
          <main className="app-main">
            {children}
          </main>
        </div>
      </div>

      {/* Mobile layout — with real top chrome (search, notifications,
          health), not just a bare content well. */}
      <div className="mobile-shell md:hidden">
        <header className="mobile-topbar">
          <span
            className={`mobile-topbar__health mobile-topbar__health--${healthState}`}
            role="status"
          >
            <span className="sr-only">{HEALTH_LABEL[healthState]}</span>
          </span>
          <span className="mobile-topbar__name">{workshopName}</span>
          <button
            type="button"
            className="icon-btn"
            aria-label="Buscar"
            onClick={openCommandPalette}
          >
            <Icon name="search" size={16} />
          </button>
          <button
            type="button"
            className="icon-btn"
            aria-label={theme === 'dark' ? 'Tema claro' : 'Tema escuro'}
            onClick={toggleTheme}
          >
            <Icon name={theme === 'dark' ? 'sun' : 'moon'} size={16} />
          </button>
          <NotificationBell />
        </header>
        {children}
        <BottomNav />
      </div>
    </div>
    </TooltipProvider>
    </ConfirmProvider>
    </ToastProvider>
  )
}
