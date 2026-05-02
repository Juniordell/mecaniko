'use client'

import { useRef, useState } from 'react'
import { uploadVoz } from '@/lib/api'
import { Button } from '@/components/primitives/Button'

interface VozUploadProps {
  osId: string
  onProcessing?: () => void
}

export function VozUpload({ osId, onProcessing }: VozUploadProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [status, setStatus] = useState<'idle' | 'uploading' | 'processando'>('idle')
  const [error, setError] = useState<string | null>(null)

  const handleFile = async (file: File) => {
    setStatus('uploading')
    setError(null)
    try {
      await uploadVoz(osId, file)
      setStatus('processando')
      onProcessing?.()
    } catch (err) {
      setError(String(err))
      setStatus('idle')
    }
  }

  return (
    <div className="space-y-2">
      <input
        ref={inputRef}
        type="file"
        accept="audio/*,.ogg,.m4a,.mp3,.wav"
        className="hidden"
        onChange={(e) => e.target.files?.[0] && handleFile(e.target.files[0])}
      />
      <Button
        variant="secondary"
        onClick={() => inputRef.current?.click()}
        disabled={status !== 'idle'}
      >
        {status === 'idle' && 'Enviar áudio de voz'}
        {status === 'uploading' && 'Enviando…'}
        {status === 'processando' && 'Transcrevendo com IA…'}
      </Button>
      {error && <p className="text-xs text-red-400">{error}</p>}
    </div>
  )
}
