'use client'

import { useRef, useState } from 'react'
import { uploadFoto } from '@/lib/api'
import { Button } from '@/components/primitives/Button'

interface FotoUploadProps {
  osId: string
  onUploaded?: (url: string) => void
}

export function FotoUpload({ osId, onUploaded }: FotoUploadProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleFiles = async (files: FileList | null) => {
    if (!files?.length) return
    setUploading(true)
    setError(null)
    try {
      for (const file of Array.from(files)) {
        const { foto_url } = await uploadFoto(osId, file)
        onUploaded?.(foto_url)
      }
    } catch (err) {
      setError(String(err))
    } finally {
      setUploading(false)
    }
  }

  return (
    <div
      className="border-2 border-dashed border-gray-700 rounded-lg p-6 text-center cursor-pointer hover:border-gray-500 transition-colors"
      onClick={() => inputRef.current?.click()}
      onDrop={(e) => { e.preventDefault(); handleFiles(e.dataTransfer.files) }}
      onDragOver={(e) => e.preventDefault()}
    >
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        multiple
        className="hidden"
        onChange={(e) => handleFiles(e.target.files)}
      />
      {uploading ? (
        <p className="text-sm text-gray-400">Enviando…</p>
      ) : (
        <p className="text-sm text-gray-400">Arraste fotos ou toque para selecionar</p>
      )}
      {error && <p className="mt-2 text-xs text-red-400">{error}</p>}
    </div>
  )
}
