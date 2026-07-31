'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Command } from 'cmdk'
import { useOSList, useClientes, useEstoque } from '@/lib/cache'
import { fmtPhone, osStatusLabel } from '@/components/primitives/Design'
import { Icon, type IconName } from '@/components/primitives/Icon'
import { useFocusTrap } from '@/components/primitives/useFocusTrap'

const PAGES: Array<{ label: string; href: string; icon: IconName }> = [
  { label: 'Ordens de Serviço', href: '/os', icon: 'clipboard' },
  { label: 'Conversas', href: '/chat', icon: 'message-circle' },
  { label: 'Agenda', href: '/agenda', icon: 'calendar' },
  { label: 'Pedidos', href: '/pedidos', icon: 'shopping-cart' },
  { label: 'Caixa', href: '/caixa', icon: 'banknote' },
  { label: 'Dashboard', href: '/dashboard', icon: 'chart' },
  { label: 'Clientes', href: '/clientes', icon: 'users' },
  { label: 'Estoque', href: '/estoque', icon: 'package' },
  { label: 'Notas e recibos', href: '/notas', icon: 'file' },
  { label: 'Configurações', href: '/configuracoes', icon: 'settings' },
]

interface Recent {
  label: string
  sub?: string
  href: string
  icon: IconName
}

const recentsKey = () =>
  `mecaniko_palette_recents_${
    typeof window !== 'undefined'
      ? localStorage.getItem('mecaniko_active_oficina') ?? 'default'
      : 'default'
  }`

function loadRecents(): Recent[] {
  try {
    const raw = localStorage.getItem(recentsKey())
    return raw ? (JSON.parse(raw) as Recent[]) : []
  } catch {
    return []
  }
}

function saveRecent(entry: Recent) {
  try {
    const next = [entry, ...loadRecents().filter((r) => r.href !== entry.href)].slice(0, 6)
    localStorage.setItem(recentsKey(), JSON.stringify(next))
  } catch {
    // localStorage unavailable (private mode) — recents just don't persist.
  }
}

const alnum = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '')
const digits = (s: string) => s.replace(/\D/g, '')

/**
 * Global command palette (⌘K / Ctrl+K). cmdk drives selection, arrow
 * keys, Enter and combobox ARIA; we drive matching (placa/phone
 * digit-insensitive) and grouping. Searches OS, clientes, estoque and
 * pages — the placeholder promises exactly what it delivers. Recents
 * are stored per oficina in localStorage.
 *
 * Also opens via the `mecaniko:focus-command` window event (mobile
 * header search launcher dispatches it).
 */
export function openCommandPalette() {
  window.dispatchEvent(new Event('mecaniko:focus-command'))
}

/** Desktop topbar launcher — the palette itself is `<CommandSearch>`,
 * mounted once at the shell root. */
export function CommandTrigger() {
  const [isMac, setIsMac] = useState(true)
  useEffect(() => {
    setIsMac(/Mac|iPhone|iPad/i.test(navigator.platform || navigator.userAgent))
  }, [])
  return (
    <div className="relative flex-1 flex justify-center max-w-[440px] mx-auto">
      <button type="button" className="topbar__cmd w-full" onClick={openCommandPalette}>
        <Icon name="search" size={13} className="shrink-0" />
        <span className="flex-1 text-left text-ink-7 truncate">
          Buscar OS, cliente, placa, peça…
        </span>
        <span className="topbar__cmd-kbd">{isMac ? '⌘K' : 'Ctrl K'}</span>
      </button>
    </div>
  )
}

export function CommandSearch() {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [recents, setRecents] = useState<Recent[]>([])
  const panelRef = useRef<HTMLDivElement>(null)
  useFocusTrap(panelRef, open)

  const { data: os = [], isLoading: osLoading } = useOSList()
  const { data: clientes = [], isLoading: cliLoading } = useClientes()
  const { data: pecas = [], isLoading: pecasLoading } = useEstoque()
  const loading = osLoading || cliLoading || pecasLoading

  const show = useCallback(() => {
    setRecents(loadRecents())
    setQuery('')
    setOpen(true)
  }, [])

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        show()
      }
    }
    const onOpenEvent = () => show()
    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('mecaniko:focus-command', onOpenEvent)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('mecaniko:focus-command', onOpenEvent)
    }
  }, [show])

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
    }
  }, [open])

  const q = query.trim().toLowerCase()

  const filteredOS =
    q.length >= 1
      ? os
          .filter(
            (o) =>
              o.numero.toLowerCase().includes(q) ||
              (o.cliente_nome ?? '').toLowerCase().includes(q) ||
              alnum(o.veiculo_placa ?? '').includes(alnum(q)),
          )
          .slice(0, 5)
      : []

  const filteredClientes =
    q.length >= 1
      ? clientes
          .filter(
            (c) =>
              c.nome.toLowerCase().includes(q) ||
              (digits(q).length >= 3 && digits(c.telefone).includes(digits(q))),
          )
          .slice(0, 4)
      : []

  const filteredPecas =
    q.length >= 1
      ? pecas
          .filter(
            (p) =>
              p.descricao.toLowerCase().includes(q) ||
              (p.sku ?? '').toLowerCase().includes(q) ||
              (p.marca ?? '').toLowerCase().includes(q),
          )
          .slice(0, 4)
      : []

  const filteredPages = PAGES.filter((p) => q.length === 0 || p.label.toLowerCase().includes(q))

  const go = (href: string, recent: Recent) => {
    saveRecent(recent)
    setOpen(false)
    router.push(href)
  }

  return (
    <>
      {open && (
        <div className="modal-bg" onMouseDown={() => setOpen(false)}>
          <div
            ref={panelRef}
            tabIndex={-1}
            onMouseDown={(e) => e.stopPropagation()}
            className="w-full h-full md:h-auto md:max-w-lg md:self-start md:mt-24 bg-surface md:border md:border-line md:rounded-mk-lg shadow-mk-xl overflow-hidden flex flex-col"
          >
            <Command shouldFilter={false} label="Busca global">
              <div className="flex items-center gap-2 px-4 border-b border-line">
                <Icon name="search" size={16} className="text-ink-7 shrink-0" />
                <Command.Input
                  data-autofocus
                  value={query}
                  onValueChange={setQuery}
                  placeholder="Buscar OS, cliente, placa, peça ou página…"
                  className="flex-1 h-control-touch md:h-control-lg bg-transparent outline-none text-base md:text-body text-ink-11 placeholder:text-ink-6"
                />
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label="Fechar busca"
                  className="icon-btn md:hidden"
                >
                  <Icon name="x" size={16} />
                </button>
              </div>

              <Command.List className="flex-1 md:max-h-[380px] overflow-y-auto p-1.5">
                {loading && q.length >= 1 && (
                  <div className="px-3 py-2 text-caption text-ink-7" aria-live="polite">
                    Carregando…
                  </div>
                )}

                <Command.Empty>
                  <div className="px-3 py-6 text-center text-caption text-ink-7">
                    Nenhum resultado para &ldquo;{query}&rdquo;
                  </div>
                </Command.Empty>

                {q.length === 0 && recents.length > 0 && (
                  <Command.Group heading="Recentes" className="cmd-group">
                    {recents.map((r) => (
                      <Command.Item
                        key={`recent-${r.href}`}
                        value={`recent-${r.href}`}
                        onSelect={() => go(r.href, r)}
                        className="cmd-item"
                      >
                        <Icon name={r.icon} size={14} className="text-ink-7 shrink-0" />
                        <div className="min-w-0 flex-1">
                          <p className="text-body text-ink-12 truncate">{r.label}</p>
                          {r.sub && <p className="text-micro text-ink-7 truncate">{r.sub}</p>}
                        </div>
                      </Command.Item>
                    ))}
                  </Command.Group>
                )}

                {filteredOS.length > 0 && (
                  <Command.Group heading="Ordens de Serviço" className="cmd-group">
                    {filteredOS.map((o) => (
                      <Command.Item
                        key={o.id}
                        value={`os-${o.id}`}
                        onSelect={() =>
                          go(`/os/${o.id}`, {
                            label: `${o.numero} · ${o.cliente_nome ?? 'Cliente'}`,
                            sub: o.veiculo_placa ?? undefined,
                            href: `/os/${o.id}`,
                            icon: 'clipboard',
                          })
                        }
                        className="cmd-item"
                      >
                        <span className="font-mono text-micro text-ink-7 shrink-0 w-16">
                          {o.numero}
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="text-body text-ink-12 font-medium truncate">
                            {o.cliente_nome ?? 'Cliente desconhecido'}
                          </p>
                          <p className="text-micro text-ink-7">
                            {o.veiculo_placa ?? '—'} · {osStatusLabel(o.status)}
                          </p>
                        </div>
                      </Command.Item>
                    ))}
                  </Command.Group>
                )}

                {filteredClientes.length > 0 && (
                  <Command.Group heading="Clientes" className="cmd-group">
                    {filteredClientes.map((c) => (
                      <Command.Item
                        key={c.id}
                        value={`cliente-${c.id}`}
                        onSelect={() =>
                          go(`/clientes/${c.id}`, {
                            label: c.nome,
                            sub: fmtPhone(c.telefone),
                            href: `/clientes/${c.id}`,
                            icon: 'user',
                          })
                        }
                        className="cmd-item"
                      >
                        <Icon name="user" size={14} className="text-ink-7 shrink-0" />
                        <div className="min-w-0 flex-1">
                          <p className="text-body text-ink-12 font-medium truncate">{c.nome}</p>
                          <p className="text-micro text-ink-7 font-mono">{fmtPhone(c.telefone)}</p>
                        </div>
                      </Command.Item>
                    ))}
                  </Command.Group>
                )}

                {filteredPecas.length > 0 && (
                  <Command.Group heading="Estoque" className="cmd-group">
                    {filteredPecas.map((p) => (
                      <Command.Item
                        key={p.id}
                        value={`peca-${p.id}`}
                        onSelect={() =>
                          go('/estoque', {
                            label: p.descricao,
                            sub: p.sku ?? p.marca ?? undefined,
                            href: '/estoque',
                            icon: 'package',
                          })
                        }
                        className="cmd-item"
                      >
                        <Icon name="package" size={14} className="text-ink-7 shrink-0" />
                        <div className="min-w-0 flex-1">
                          <p className="text-body text-ink-12 font-medium truncate">
                            {p.descricao}
                          </p>
                          <p className="text-micro text-ink-7">
                            {p.sku ? `${p.sku} · ` : ''}
                            {p.quantidade} em estoque
                          </p>
                        </div>
                      </Command.Item>
                    ))}
                  </Command.Group>
                )}

                {filteredPages.length > 0 && (
                  <Command.Group heading="Páginas" className="cmd-group">
                    {filteredPages.map((p) => (
                      <Command.Item
                        key={p.href}
                        value={`page-${p.href}`}
                        onSelect={() =>
                          go(p.href, { label: p.label, href: p.href, icon: p.icon })
                        }
                        className="cmd-item"
                      >
                        <Icon name={p.icon} size={14} className="text-ink-7 shrink-0" />
                        <span className="text-body text-ink-12">{p.label}</span>
                      </Command.Item>
                    ))}
                  </Command.Group>
                )}
              </Command.List>

              <div className="px-4 py-2 text-meta text-ink-7 border-t border-line-soft bg-surface-2 hidden md:flex items-center gap-3">
                <span>↑↓ navega</span>
                <span>↵ abre</span>
                <span>Esc fecha</span>
              </div>
            </Command>
          </div>
        </div>
      )}
    </>
  )
}
