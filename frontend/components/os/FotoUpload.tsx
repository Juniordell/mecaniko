'use client'

import { useRef, useState } from 'react'
import { uploadFoto, deleteFoto, photoUrl } from '@/lib/api'
import { useConfirm } from '@/components/primitives/Confirm'
import { Icon } from '@/components/primitives/Icon'
import { Spinner } from '@/components/primitives/Spinner'

interface FotoUploadProps {
  osId: string
  fotos: string[]
  onUploaded?: () => void
}

export function FotoUpload({ osId, fotos, onUploaded }: FotoUploadProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null)
  const [dragActive, setDragActive] = useState(false)
  const [removing, setRemoving] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const confirm = useConfirm()

  const uploading = progress !== null

  const handleFiles = async (files: FileList | null) => {
    if (!files?.length || uploading) return
    const list = Array.from(files)
    setProgress({ done: 0, total: list.length })
    setError(null)
    try {
      for (let i = 0; i < list.length; i++) {
        await uploadFoto(osId, list[i])
        setProgress({ done: i + 1, total: list.length })
        onUploaded?.()
      }
    } catch (err) {
      setError(String(err))
    } finally {
      setProgress(null)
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
      {/* The whole surface is a dropzone; dragging anywhere over it highlights. */}
      <div
        onDrop={(e) => {
          e.preventDefault()
          setDragActive(false)
          handleFiles(e.dataTransfer.files)
        }}
        onDragOver={(e) => e.preventDefault()}
        onDragEnter={(e) => { e.preventDefault(); setDragActive(true) }}
        onDragLeave={(e) => {
          // Only clear when leaving the container, not moving between children.
          if (!e.currentTarget.contains(e.relatedTarget as Node)) setDragActive(false)
        }}
        className={`rounded-mk-lg border-2 border-dashed transition-colors p-2 ${
          dragActive ? 'border-accent bg-accent-soft' : 'border-line'
        }`}
      >
        <div className="flex flex-wrap gap-2">
          {fotos.map((url, i) => (
            <div
              key={url}
              className="group relative w-20 h-20 rounded-mk-md overflow-hidden bg-surface-2 border border-line-soft shrink-0"
            >
              <img src={photoUrl(url)} alt={`Foto ${i + 1}`} className="w-full h-full object-cover" />
              <button
                type="button"
                onClick={() => handleDelete(url)}
                disabled={removing === url}
                aria-label="Remover foto"
                className="absolute top-1 right-1 w-6 h-6 rounded-full bg-ink-12/65 hover:bg-red text-white flex items-center justify-center opacity-0 group-hover:opacity-100 focus:opacity-100 transition-all disabled:opacity-50"
              >
                {removing === url ? <Spinner size="sm" /> : <Icon name="x" size={12} />}
              </button>
            </div>
          ))}
          <button
            type="button"
            onClick={() => !uploading && inputRef.current?.click()}
            disabled={uploading}
            className="w-20 h-20 rounded-mk-md border-2 border-dashed border-line hover:border-ink-12 transition-colors flex flex-col items-center justify-center gap-1 text-ink-7 hover:text-ink-11 disabled:opacity-50 shrink-0"
          >
            {uploading ? (
              <span className="text-meta font-medium text-center px-1 num">
                {progress.done}/{progress.total}
              </span>
            ) : (
              <>
                <Icon name="plus" size={16} />
                <span className="text-meta font-medium">Foto</span>
              </>
            )}
          </button>
        </div>
        {fotos.length === 0 && !uploading && (
          <p className="text-micro text-ink-7 mt-2 px-1">
            Arraste fotos aqui ou toque em <span className="font-medium">Foto</span>.
          </p>
        )}
      </div>
      {error && (
        <p className="mt-2 text-micro text-red" role="alert" aria-live="polite">
          {error}
        </p>
      )}
    </div>
  )
}
