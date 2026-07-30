'use client'

import { useRef, useState } from 'react'
import { uploadFoto, deleteFoto, photoUrl } from '@/lib/api'
import { useConfirm } from '@/components/primitives/Confirm'

interface FotoUploadProps {
  osId: string
  fotos: string[]
  onUploaded?: () => void
}

export function FotoUpload({ osId, fotos, onUploaded }: FotoUploadProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [uploading, setUploading] = useState(false)
  const [removing, setRemoving] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const confirm = useConfirm()

  const handleFiles = async (files: FileList | null) => {
    if (!files?.length) return
    setUploading(true)
    setError(null)
    try {
      for (const file of Array.from(files)) {
        await uploadFoto(osId, file)
        onUploaded?.()
      }
    } catch (err) {
      setError(String(err))
    } finally {
      setUploading(false)
    }
  }

  const handleDelete = async (url: string) => {
    const ok = await confirm({
      title: 'Remover foto',
      message: 'Essa ação não pode ser desfeita.',
      confirmLabel: 'Remover',
      variant: 'danger',
    })
    if (!ok) return
    setRemoving(url)
    setError(null)
    try {
      await deleteFoto(osId, url)
      onUploaded?.()
    } catch (err) {
      setError(String(err))
    } finally {
      setRemoving(null)
    }
  }

  return (
    <div>
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        multiple
        className="hidden"
        onChange={(e) => handleFiles(e.target.files)}
      />
      <div className="flex flex-wrap gap-2">
        {fotos.map((url, i) => (
          <div
            key={url}
            className="group relative w-20 h-20 rounded-lg overflow-hidden bg-surface-2 border border-line-soft shrink-0"
          >
            <img src={photoUrl(url)} alt={`Foto ${i + 1}`} className="w-full h-full object-cover" />
            <button
              type="button"
              onClick={() => handleDelete(url)}
              disabled={removing === url}
              aria-label="Remover foto"
              className="absolute top-1 right-1 w-5 h-5 rounded-full bg-black/65 hover:bg-red-600 text-white flex items-center justify-center text-caption leading-none opacity-0 group-hover:opacity-100 focus:opacity-100 transition-all disabled:opacity-50"
            >
              {removing === url ? (
                <svg width="10" height="10" viewBox="0 0 24 24" className="animate-spin" fill="none" stroke="currentColor" strokeWidth="3">
                  <circle cx="12" cy="12" r="9" strokeOpacity="0.3" />
                  <path d="M21 12a9 9 0 0 0-9-9" strokeLinecap="round" />
                </svg>
              ) : (
                <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
                  <line x1="6" y1="6" x2="18" y2="18" />
                  <line x1="18" y1="6" x2="6" y2="18" />
                </svg>
              )}
            </button>
          </div>
        ))}
        <button
          type="button"
          onClick={() => !uploading && inputRef.current?.click()}
          onDrop={(e) => { e.preventDefault(); handleFiles(e.dataTransfer.files) }}
          onDragOver={(e) => e.preventDefault()}
          disabled={uploading}
          className="w-20 h-20 rounded-lg border-2 border-dashed border-line hover:border-ink-12 transition-colors flex flex-col items-center justify-center gap-1 text-ink-7 hover:text-ink-11 disabled:opacity-50 shrink-0"
        >
          {uploading ? (
            <span className="text-meta text-center px-1">Enviando…</span>
          ) : (
            <>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
                <line x1="12" y1="5" x2="12" y2="19" />
                <line x1="5" y1="12" x2="19" y2="12" />
              </svg>
              <span className="text-meta font-medium">Foto</span>
            </>
          )}
        </button>
      </div>
      {error && <p className="mt-2 text-xs text-red">{error}</p>}
    </div>
  )
}
