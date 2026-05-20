'use client'

import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'
import { initials, tintFor } from '@/components/primitives/Design'
import { setActiveOficina } from '@/lib/api'
import { useWorkspaces } from '@/lib/cache'

const OsIcon = () => (
  <svg width="15" height="15" viewBox="0 0 16 16" fill="none">
    <rect x="2.5" y="3" width="11" height="10" rx="2" stroke="currentColor" strokeWidth="1.4" />
    <rect x="2.5" y="3" width="11" height="3" rx="1.5" fill="currentColor" fillOpacity="0.15" />
    <path d="M5 8.5h6M5 11h4" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
  </svg>
)
const DashIcon = () => (
  <svg width="15" height="15" viewBox="0 0 16 16" fill="none">
    <path
      d="M2 13.5V9l3-1.5L8 10l3-3.5 3 1V13.5"
      stroke="currentColor"
      strokeWidth="1.4"
      strokeLinejoin="round"
      strokeLinecap="round"
    />
    <circle cx="5" cy="7.5" r="1.2" fill="currentColor" />
    <circle cx="8" cy="10" r="1.2" fill="currentColor" />
    <circle cx="11" cy="6.5" r="1.2" fill="currentColor" />
  </svg>
)
const CliIcon = () => (
  <svg width="15" height="15" viewBox="0 0 16 16" fill="none">
    <circle cx="8" cy="6" r="2.5" stroke="currentColor" strokeWidth="1.4" />
    <path
      d="M3 13.5c0-2.3 2.2-4 5-4s5 1.7 5 4"
      stroke="currentColor"
      strokeWidth="1.4"
      strokeLinecap="round"
    />
  </svg>
)
const PartsIcon = () => (
  <svg width="15" height="15" viewBox="0 0 16 16" fill="none">
    <path
      d="M2.5 5L8 2l5.5 3v6L8 14 2.5 11V5z"
      stroke="currentColor"
      strokeWidth="1.4"
      strokeLinejoin="round"
    />
    <path
      d="M2.5 5L8 8m0 0l5.5-3M8 8v6"
      stroke="currentColor"
      strokeWidth="1.4"
      strokeLinejoin="round"
    />
  </svg>
)
const InvoIcon = () => (
  <svg width="15" height="15" viewBox="0 0 16 16" fill="none">
    <path
      d="M3.5 1.5h6.5L13 4.5v9.5c0 .3-.2.5-.5.5h-9c-.3 0-.5-.2-.5-.5v-12c0-.3.2-.5.5-.5z"
      stroke="currentColor"
      strokeWidth="1.4"
      strokeLinejoin="round"
    />
    <path
      d="M9.5 1.5V4.5h3.5M5.5 8h5M5.5 10.5h5M5.5 6h2.5"
      stroke="currentColor"
      strokeWidth="1.4"
      strokeLinecap="round"
    />
  </svg>
)
const CfgIcon = () => (
  <svg width="15" height="15" viewBox="0 0 16 16" fill="none">
    <circle cx="8" cy="8" r="2" stroke="currentColor" strokeWidth="1.4" />
    <path
      d="M8 1.5v1.8M8 12.7v1.8M14.5 8h-1.8M3.3 8H1.5M12.6 3.4l-1.3 1.3M4.7 11.3l-1.3 1.3M12.6 12.6l-1.3-1.3M4.7 4.7L3.4 3.4"
      stroke="currentColor"
      strokeWidth="1.4"
      strokeLinecap="round"
    />
  </svg>
)
const SignOutIcon = () => (
  <svg width="13" height="13" viewBox="0 0 16 16" fill="none">
    <path
      d="M6 2.5H3.5A1 1 0 0 0 2.5 3.5v9a1 1 0 0 0 1 1H6"
      stroke="currentColor"
      strokeWidth="1.4"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M10 11l3-3-3-3M13 8H6.5"
      stroke="currentColor"
      strokeWidth="1.4"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
)

const CaixaIcon = () => (
  <svg width="15" height="15" viewBox="0 0 16 16" fill="none">
    <rect x="2" y="4" width="12" height="9" rx="1.5" stroke="currentColor" strokeWidth="1.4" />
    <path d="M2 7h12" stroke="currentColor" strokeWidth="1.4" />
    <circle cx="8" cy="10" r="1.5" stroke="currentColor" strokeWidth="1.4" />
  </svg>
)
const EstoqueIcon = () => (
  <svg width="15" height="15" viewBox="0 0 16 16" fill="none">
    <rect x="2" y="3.5" width="12" height="9" rx="1" stroke="currentColor" strokeWidth="1.4" />
    <line x1="2" y1="6.5" x2="14" y2="6.5" stroke="currentColor" strokeWidth="1.4" />
    <line x1="2" y1="9.5" x2="14" y2="9.5" stroke="currentColor" strokeWidth="1.4" />
    <line x1="6" y1="3.5" x2="6" y2="12.5" stroke="currentColor" strokeWidth="1.4" />
    <line x1="10" y1="3.5" x2="10" y2="12.5" stroke="currentColor" strokeWidth="1.4" />
  </svg>
)
const AgendaIcon = () => (
  <svg width="15" height="15" viewBox="0 0 16 16" fill="none">
    <rect x="2" y="3" width="12" height="11" rx="1.4" stroke="currentColor" strokeWidth="1.4" />
    <line x1="2" y1="6" x2="14" y2="6" stroke="currentColor" strokeWidth="1.4" />
    <line x1="5" y1="1.5" x2="5" y2="4" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
    <line x1="11" y1="1.5" x2="11" y2="4" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
  </svg>
)
const ChatIcon = () => (
  <svg width="15" height="15" viewBox="0 0 16 16" fill="none">
    <path d="M2.5 4.5C2.5 3.4 3.4 2.5 4.5 2.5h7C12.6 2.5 13.5 3.4 13.5 4.5v5C13.5 10.6 12.6 11.5 11.5 11.5H7L4 13.5V11.5C3.4 11.5 2.5 10.6 2.5 9.5V4.5z"
      stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" />
  </svg>
)

const navLinks = [
  { href: '/os', label: 'Workflow', Icon: OsIcon },
  { href: '/chat', label: 'Conversas', Icon: ChatIcon },
  { href: '/agenda', label: 'Agenda', Icon: AgendaIcon },
  { href: '/pedidos', label: 'Pedidos', Icon: PartsIcon },
  { href: '/caixa', label: 'Caixa', Icon: CaixaIcon },
  { href: '/dashboard', label: 'Dashboard', Icon: DashIcon },
]

const cadastros = [
  { href: '/clientes', label: 'Clientes', Icon: CliIcon },
  { href: '/estoque', label: 'Estoque', Icon: EstoqueIcon },
  { href: '/notas', label: 'Notas e recibos', Icon: InvoIcon },
]

function WorkspaceSwitcher({ workshopName }: { workshopName: string }) {
  const { data: workspaces } = useWorkspaces()
  const [open, setOpen] = useState(false)
  const [activeId, setActiveId] = useState<string | null>(
    typeof window !== 'undefined'
      ? localStorage.getItem('mecaniko_active_oficina')
      : null,
  )
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    function onClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false)
      }
    }
    document.addEventListener('mousedown', onClick)
    return () => document.removeEventListener('mousedown', onClick)
  }, [open])

  function switchTo(id: string | null) {
    setActiveOficina(id)
    setActiveId(id)
    setOpen(false)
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

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-label="Trocar oficina ativa"
        aria-haspopup="menu"
        aria-expanded={open}
        className="w-full px-3 py-3 flex items-center gap-2.5 border-b border-[var(--sidebar-line)] hover:bg-[var(--sidebar-bg-2)] transition-colors text-left"
      >
        <div className="w-control h-control rounded-mk-md bg-accent flex items-center justify-center text-[var(--ink-12)] font-bold shrink-0 shadow-[0_0_0_1px_rgba(255,255,255,0.04),0_2px_6px_-1px_rgba(232,183,53,0.35)]">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
            <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.8" />
            <rect x="9" y="5" width="6" height="6" rx="1.5" fill="currentColor" />
            <rect x="11" y="11" width="2" height="7" fill="currentColor" />
            <rect x="13" y="14" width="2" height="1.5" fill="currentColor" />
          </svg>
        </div>
        <div className="flex-1 min-w-0">
          <div className="text-body font-semibold text-white truncate">
            {activeName}
          </div>
          <div className="text-meta text-[var(--sidebar-mute)] uppercase">
            {showSwitcher
              ? `${list.length} oficinas`
              : list.length === 1
              ? '1 oficina'
              : 'Carregando…'}
          </div>
        </div>
        <span className="text-[var(--sidebar-mute)] opacity-55">
          <svg width="11" height="11" viewBox="0 0 12 12" fill="none">
            <path
              d="M3 5l3 3 3-3"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </span>
      </button>

      {open && showSwitcher && (
        <div className="absolute left-2 right-2 top-[58px] z-50 bg-[var(--sidebar-bg-2)] border border-[var(--sidebar-line)] rounded-mk-md shadow-mk-xl py-1">
          <div className="px-3 py-1.5 text-meta uppercase text-[var(--sidebar-mute)]">
            Oficinas
          </div>
          {list.map((w) => {
            const isActive =
              activeId === w.oficina_id || (!activeId && w.is_default)
            return (
              <button
                key={w.oficina_id}
                onClick={() =>
                  switchTo(w.is_default && !activeId ? null : w.oficina_id)
                }
                className={
                  'w-full text-left px-3 py-2 flex items-center gap-2 text-caption hover:bg-[var(--sidebar-bg)] transition-colors ' +
                  (isActive ? 'text-white' : 'text-[var(--sidebar-text)]')
                }
              >
                <div className="flex-1 min-w-0 truncate">{w.nome}</div>
                <span className="text-meta text-[var(--sidebar-mute)] uppercase">
                  {w.role}
                </span>
                {isActive && (
                  <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
                    <path
                      d="M2.5 6.2l2.4 2.4 4.6-4.6"
                      stroke="currentColor"
                      strokeWidth="1.6"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                )}
              </button>
            )
          })}
        </div>
      )}
    </div>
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
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    function onClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false)
      }
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('mousedown', onClick)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onClick)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  const label = userName ?? userEmail ?? workshopName
  const sub = userEmail && userName ? userEmail : userEmail ?? null

  return (
    <div ref={ref} className="relative border-t border-[var(--sidebar-line)]">
      {open && (
        <div
          role="menu"
          className="absolute left-2 right-2 bottom-[60px] z-50 bg-[var(--sidebar-bg-2)] border border-[var(--sidebar-line)] rounded-mk-md shadow-mk-xl py-1"
        >
          <div className="px-3 py-2">
            <div className="text-caption font-semibold text-white truncate">
              {label}
            </div>
            {sub && (
              <div className="text-meta text-[var(--sidebar-mute)] truncate">
                {sub}
              </div>
            )}
          </div>
          <div className="h-px bg-[var(--sidebar-line)] my-1" />
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setOpen(false)
              onLogout()
            }}
            className="w-full text-left px-3 py-2 flex items-center gap-2 text-caption text-[var(--sidebar-text)] hover:bg-[var(--sidebar-bg)] hover:text-white transition-colors"
          >
            <SignOutIcon />
            <span>Sair</span>
          </button>
        </div>
      )}

      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-label="Conta e sessão"
        aria-haspopup="menu"
        aria-expanded={open}
        className="w-full px-3 py-2.5 flex items-center gap-2.5 hover:bg-[var(--sidebar-bg-2)] transition-colors text-left"
      >
        <div className={`avatar avatar--md ${tintFor(label)}`}>
          {initials(label)}
        </div>
        <div className="flex-1 min-w-0">
          <div className="text-caption font-semibold text-white truncate">
            {label}
          </div>
          <div className="text-meta text-[var(--sidebar-mute)] truncate">
            {sub ?? 'Conta'}
          </div>
        </div>
        <span className="text-[var(--sidebar-mute)] opacity-55">
          <svg width="11" height="11" viewBox="0 0 12 12" fill="none">
            <path
              d={open ? 'M3 5l3 3 3-3' : 'M3 7l3-3 3 3'}
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </span>
      </button>
    </div>
  )
}

interface SidebarCounts {
  os?: number
  pedidos?: number
  clientes?: number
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

  const countFor = (href: string): number | undefined => {
    if (href === '/os') return counts?.os
    if (href === '/pedidos') return counts?.pedidos
    if (href === '/clientes') return counts?.clientes
    if (href === '/chat') return counts?.chat
    return undefined
  }

  return (
    <aside className="h-full bg-[var(--sidebar-bg)] text-[var(--sidebar-text)] flex flex-col border-r border-[var(--sidebar-line)]">
      {/* Workspace switcher */}
      <WorkspaceSwitcher workshopName={workshopName} />

      {/* Nav */}
      <nav className="flex-1 flex flex-col px-2 py-1 gap-0.5 overflow-y-auto">
        {visibleNav.map(({ href, label, Icon }) => {
          const active = isActive(href)
          const count = countFor(href)
          return (
            <Link
              key={href}
              href={href}
              className={'nav-item' + (active ? ' nav-item--active' : '')}
            >
              <Icon />
              <span className="nav-item__label">{label}</span>
              {count !== undefined && count > 0 && (
                <span className="nav-item__count">{count}</span>
              )}
            </Link>
          )
        })}

        {visibleCadastros.length > 0 && (
          <div className="sb-section px-2.5 pt-4 pb-1.5">
            <span>Cadastros</span>
          </div>
        )}

        {visibleCadastros.map(({ href, label, Icon }) => {
          const active = isActive(href)
          const count = countFor(href)
          return (
            <Link
              key={href}
              href={href}
              className={'nav-item' + (active ? ' nav-item--active' : '')}
            >
              <Icon />
              <span className="nav-item__label">{label}</span>
              {count !== undefined && count > 0 && (
                <span className="nav-item__count">{count}</span>
              )}
            </Link>
          )
        })}

        <div className="flex-1" />

        {showConfig && (
        <Link
          href="/configuracoes"
          className={
            'nav-item mt-2' + (isActive('/configuracoes') ? ' nav-item--active' : '')
          }
        >
          <CfgIcon />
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
