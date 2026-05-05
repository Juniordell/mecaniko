'use client'

import { useRef, useState } from 'react'
import { uploadFoto, photoUrl } from '@/lib/api'

interface FotoUploadProps {
  osId: string
  fotos: string[]
  onUploaded?: () => void
}

export function FotoUpload({ osId, fotos, onUploaded }: FotoUploadProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState<string | null>(null)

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
            className="w-20 h-20 rounded-lg overflow-hidden bg-surface-2 border border-line-soft shrink-0"
          >
            <img src={photoUrl(url)} alt={`Foto ${i + 1}`} className="w-full h-full object-cover" />
          </div>
        ))}
        <button
          type="button"
          onClick={() => !uploading && inputRef.current?.click()}
          onDrop={(e) => { e.preventDefault(); handleFiles(e.dataTransfer.files) }}
          onDragOver={(e) => e.preventDefault()}
          disabled={uploading}
          className="w-20 h-20 rounded-lg border-2 border-dashed border-line hover:border-gunmetal transition-colors flex flex-col items-center justify-center gap-1 text-faint hover:text-mute disabled:opacity-50 shrink-0"
        >
          {uploading ? (
            <span className="text-[10px] text-center px-1">Enviando…</span>
          ) : (
            <>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
                <line x1="12" y1="5" x2="12" y2="19" />
                <line x1="5" y1="12" x2="19" y2="12" />
              </svg>
              <span className="text-[10px] font-medium">Foto</span>
            </>
          )}
        </button>
      </div>
      {error && <p className="mt-2 text-xs text-red-500">{error}</p>}
    </div>
  )
}
