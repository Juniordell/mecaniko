import { SkeletonChatInbox } from '@/components/primitives/Skeleton'

/**
 * Mirrors the real split-view (inbox column + thread pane) so the route
 * skeleton doesn't flash a different layout/title ("Chat") before the
 * page's own "Conversas" shell mounts.
 */
export default function Loading() {
  return (
    <div className="chat-shell bg-surface">
      <div className="w-full md:w-80 border-r border-line flex flex-col bg-surface">
        <div className="p-3 border-b border-line">
          <h1 className="text-h3 font-bold text-ink-12 mb-2">Conversas</h1>
          <div className="mk-skel h-control-lg rounded-mk-md" />
        </div>
        <div className="flex-1 overflow-y-auto" aria-busy="true" aria-label="Carregando conversas">
          <SkeletonChatInbox />
        </div>
      </div>
      <div className="flex-1 hidden md:flex items-center justify-center text-ink-7">
        <span className="text-caption">Carregando conversa…</span>
      </div>
    </div>
  )
}
