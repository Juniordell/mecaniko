'use client'

import Link from 'next/link'
import { useState } from 'react'
import { Avatar } from '@/components/primitives/Design'
import { Icon, type IconName } from '@/components/primitives/Icon'
import { Popover } from '@/components/primitives/Popover'
import { setActiveOficina } from '@/lib/api'
import { useWorkspaces } from '@/lib/cache'

const navLinks: Array<{ href: string; label: string; icon: IconName }> = [
  { href: '/os', label: 'Ordens', icon: 'clipboard' },
  { href: '/chat', label: 'Conversas', icon: 'message-circle' },
  { href: '/agenda', label: 'Agenda', icon: 'calendar' },
  { href: '/pedidos', label: 'Pedidos', icon: 'shopping-cart' },
  { href: '/caixa', label: 'Caixa', icon: 'banknote' },
  { href: '/dashboard', label: 'Dashboard', icon: 'chart' },
]

const cadastros: Array<{ href: string; label: string; icon: IconName }> = [
  { href: '/clientes', label: 'Clientes', icon: 'users' },
  { href: '/estoque', label: 'Estoque', icon: 'package' },
  { href: '/notas', label: 'Notas e recibos', icon: 'file' },
]

function BrandMark() {
  return (
    <div className="w-control h-control rounded-mk-md bg-accent flex items-center justify-center text-[var(--ink-12)] font-bold shrink-0 shadow-mk-sm">
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.8" />
        <rect x="9" y="5" width="6" height="6" rx="1.5" fill="currentColor" />
        <rect x="11" y="11" width="2" height="7" fill="currentColor" />
        <rect x="13" y="14" width="2" height="1.5" fill="currentColor" />
      </svg>
    </div>
  )
}

function WorkspaceSwitcher({ workshopName }: { workshopName: string }) {
  const { data: workspaces } = useWorkspaces()
  const [activeId] = useState<string | null>(
    typeof window !== 'undefined'
      ? localStorage.getItem('mecaniko_active_oficina')
      : null,
  )

  function switchTo(id: string | null) {
    setActiveOficina(id)
    // Hard reload — every cached SWR query is keyed off the bearer token,
    // and our caches don't include the active oficina in the key. Reload
    // is the safest way to evict stale tenant data.
    window.location.reload()
  }

  const list = workspaces ?? []
  const activeName =
    list.find((w) => w.oficina_id === activeId)?.nome ??
    list.find((w) => w.is_default)?.nome ??
    workshopName
  const showSwitcher = list.length > 1

  const block = (
    <>
      <BrandMark />
      <div className="flex-1 min-w-0">
        <div className="text-body font-semibold text-white truncate">{activeName}</div>
        <div className="text-meta text-[var(--sidebar-mute)] uppercase">
          {showSwitcher
            ? `${list.length} oficinas`
            : list.length === 1
            ? '1 oficina'
            : 'Carregando…'}
        </div>
      </div>
    </>
  )

  // Single oficina: static identity block — no chevron, no popup
  // semantics, nothing pretending to be interactive.
  if (!showSwitcher) {
    return (
      <div className="w-full px-3 py-3 flex items-center gap-2.5 border-b border-[var(--sidebar-line)]">
        {block}
      </div>
    )
  }

  return (
    <Popover
      align="start"
      className="w-60 p-1"
      trigger={
        <button
          type="button"
          aria-label="Trocar oficina ativa"
          className="w-full px-3 py-3 flex items-center gap-2.5 border-b border-[var(--sidebar-line)] hover:bg-[var(--sidebar-bg-2)] transition-colors text-left"
        >
          {block}
          <Icon name="chevron-down" size={12} className="text-[var(--sidebar-mute)] opacity-55 shrink-0" />
        </button>
      }
    >
      <div className="px-2 py-1.5 text-meta uppercase text-ink-7">Oficinas</div>
      {list.map((w) => {
        const isActive = activeId === w.oficina_id || (!activeId && w.is_default)
        return (
          <button
            key={w.oficina_id}
            onClick={() => switchTo(w.is_default && !activeId ? null : w.oficina_id)}
            className="w-full text-left px-2 h-control-lg flex items-center gap-2 text-caption text-ink-10 rounded-mk-sm hover:bg-ink-1 transition-colors"
          >
            <div className="flex-1 min-w-0 truncate font-medium">{w.nome}</div>
            <span className="text-meta text-ink-7 uppercase">{w.role}</span>
            {isActive && <Icon name="check" size={12} className="text-green shrink-0" />}
          </button>
        )
      })}
    </Popover>
  )
}

function UserMenu({
  userName,
  userEmail,
  workshopName,
  onLogout,
}: {
  userName?: string | null
  userEmail?: string | null
  workshopName: string
  onLogout: () => void
}) {
  const label = userName ?? userEmail ?? workshopName
  const sub = userEmail && userName ? userEmail : userEmail ?? null

  return (
    <div className="border-t border-[var(--sidebar-line)]">
      <Popover
        align="start"
        sideOffset={8}
        className="w-60 p-1"
        trigger={
          <button
            type="button"
            aria-label="Conta e sessão"
            className="w-full px-3 py-2.5 flex items-center gap-2.5 hover:bg-[var(--sidebar-bg-2)] transition-colors text-left"
          >
            <Avatar name={label} size="md" />
            <div className="flex-1 min-w-0">
              <div className="text-caption font-semibold text-white truncate">{label}</div>
              <div className="text-meta text-[var(--sidebar-mute)] truncate">{sub ?? 'Conta'}</div>
            </div>
            <Icon name="chevron-up" size={12} className="text-[var(--sidebar-mute)] opacity-55 shrink-0" />
          </button>
        }
      >
        <div className="px-2 py-2">
          <div className="text-caption font-semibold text-ink-12 truncate">{label}</div>
          {sub && <div className="text-meta text-ink-7 truncate">{sub}</div>}
        </div>
        <div className="h-px bg-line-soft my-1" />
        <button
          type="button"
          onClick={onLogout}
          className="w-full text-left px-2 h-control flex items-center gap-2 text-caption text-ink-10 rounded-mk-sm hover:bg-red-soft hover:text-red-deep transition-colors"
        >
          <Icon name="logout" size={14} />
          <span>Sair</span>
        </button>
      </Popover>
    </div>
  )
}

interface SidebarCounts {
  os?: number
  pedidos?: number
  chat?: number
}

type Role = 'admin' | 'gerente' | 'mecanico' | 'recepcao'

interface SidebarProps {
  pathname: string
  onLogout: () => void
  workshopName: string
  /** Logged-in user — used for the bottom user-block. Falls back to
   * workshopName when null (cold-start before /me loads). */
  userName?: string | null
  userEmail?: string | null
  counts?: SidebarCounts
  role?: Role
}

// Whitelist per role. Anything not listed is hidden.
const ALLOWED: Record<Role, Set<string>> = {
  admin: new Set([
    '/os', '/chat', '/agenda', '/pedidos', '/caixa', '/dashboard',
    '/clientes', '/estoque', '/notas', '/configuracoes',
  ]),
  gerente: new Set([
    '/os', '/chat', '/agenda', '/pedidos', '/caixa', '/dashboard',
    '/clientes', '/estoque', '/notas', '/configuracoes',
  ]),
  recepcao: new Set([
    '/os', '/chat', '/agenda', '/pedidos',
    '/clientes', '/estoque', '/notas',
  ]),
  mecanico: new Set(['/os', '/chat', '/agenda', '/pedidos']),
}

export function Sidebar({
  pathname,
  onLogout,
  workshopName,
  userName,
  userEmail,
  counts,
  role = 'admin',
}: SidebarProps) {
  const allowed = ALLOWED[role] ?? ALLOWED.admin
  const visibleNav = navLinks.filter((l) => allowed.has(l.href))
  const visibleCadastros = cadastros.filter((l) => allowed.has(l.href))
  const showConfig = allowed.has('/configuracoes')

  const isActive = (href: string) =>
    pathname === href || pathname.startsWith(href + '/')

  // Actionable to-dos only. Clientes total was removed on purpose: a
  // table size is not a task count and reads as noise at 1000+ clients.
  const countFor = (href: string): number | undefined => {
    if (href === '/os') return counts?.os
    if (href === '/pedidos') return counts?.pedidos
    if (href === '/chat') return counts?.chat
    return undefined
  }

  const renderLink = ({ href, label, icon }: { href: string; label: string; icon: IconName }) => {
    const active = isActive(href)
    const count = countFor(href)
    return (
      <Link
        key={href}
        href={href}
        className={'nav-item' + (active ? ' nav-item--active' : '')}
      >
        <Icon name={icon} size={16} strokeWidth={1.5} />
        <span className="nav-item__label">{label}</span>
        {count !== undefined && count > 0 && (
          <span className="nav-item__count">{count > 99 ? '99+' : count}</span>
        )}
      </Link>
    )
  }

  return (
    <aside className="h-full bg-[var(--sidebar-bg)] text-[var(--sidebar-text)] flex flex-col border-r border-[var(--sidebar-line)]">
      {/* Workspace switcher */}
      <WorkspaceSwitcher workshopName={workshopName} />

      {/* Nav */}
      <nav className="flex-1 flex flex-col px-2 py-1 gap-0.5 overflow-y-auto">
        {visibleNav.map(renderLink)}

        {visibleCadastros.length > 0 && (
          <div className="sb-section px-2.5 pt-4 pb-1.5">
            <span>Cadastros</span>
          </div>
        )}

        {visibleCadastros.map(renderLink)}

        <div className="flex-1" />

        {showConfig && (
          <Link
            href="/configuracoes"
            className={
              'nav-item mt-2' + (isActive('/configuracoes') ? ' nav-item--active' : '')
            }
          >
            <Icon name="settings" size={16} strokeWidth={1.5} />
            <span className="nav-item__label">Configurações</span>
          </Link>
        )}
      </nav>

      {/* User block — opens a menu (account info + explicit Sair),
          instead of logging out on a single misclick. The workshop
          name lives in the WorkspaceSwitcher at the top. */}
      <UserMenu
        userName={userName}
        userEmail={userEmail}
        workshopName={workshopName}
        onLogout={onLogout}
      />
    </aside>
  )
}
