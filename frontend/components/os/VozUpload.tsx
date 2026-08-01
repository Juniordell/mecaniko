'use client'

import { useEffect, useRef, useState } from 'react'
import { uploadVoz } from '@/lib/api'
import { Icon } from '@/components/primitives/Icon'
import { Spinner } from '@/components/primitives/Spinner'

type Status = 'idle' | 'recording' | 'recorded' | 'uploading' | 'processando'

interface VozUploadProps {
  osId: string
  onProcessing?: () => void
}

// Geometric stop glyph — lucide has no stop in the curated Icon registry.
const StopIcon = () => (
  <svg width="11" height="11" viewBox="0 0 12 12" fill="currentColor" aria-hidden="true">
    <rect x="2" y="2" width="8" height="8" rx="1" />
  </svg>
)

const fmtTime = (s: number) => {
  const m = Math.floor(s / 60).toString().padStart(2, '0')
  const sec = (s % 60).toString().padStart(2, '0')
  return `${m}:${sec}`
}

const extForMime = (mime: string) => {
  if (mime.includes('webm')) return 'webm'
  if (mime.includes('ogg')) return 'ogg'
  if (mime.includes('mp4') || mime.includes('m4a')) return 'm4a'
  if (mime.includes('mpeg')) return 'mp3'
  if (mime.includes('wav')) return 'wav'
  return 'webm'
}

export function VozUpload({ osId, onProcessing }: VozUploadProps) {
  const [status, setStatus] = useState<Status>('idle')
  const [error, setError] = useState<string | null>(null)
  const [recordedBlob, setRecordedBlob] = useState<Blob | null>(null)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const [duration, setDuration] = useState(0)

  const mediaRecorderRef = useRef<MediaRecorder | null>(null)
  const chunksRef = useRef<Blob[]>([])
  const streamRef = useRef<MediaStream | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const timerRef = useRef<number | null>(null)

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearInterval(timerRef.current)
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop())
      }
    }
  }, [])

  // Revoke any previous preview URL when it changes
  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl)
    }
  }, [previewUrl])

  function stopStream() {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current)
      timerRef.current = null
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop())
      streamRef.current = null
    }
    mediaRecorderRef.current = null
  }

  async function startRecording() {
    setError(null)
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      setError('Gravação não suportada neste navegador.')
      return
    }
    if (typeof window !== 'undefined' && typeof window.MediaRecorder === 'undefined') {
      setError('Gravação não suportada neste navegador.')
      return
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      streamRef.current = stream
      const mr = new MediaRecorder(stream)
      chunksRef.current = []
      mr.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data)
      }
      mr.onstop = () => {
        const mime = mr.mimeType || 'audio/webm'
        const blob = new Blob(chunksRef.current, { type: mime })
        setRecordedBlob(blob)
        setPreviewUrl(URL.createObjectURL(blob))
        stopStream()
        setStatus('recorded')
      }
      mediaRecorderRef.current = mr
      mr.start()
      setStatus('recording')
      setDuration(0)
      timerRef.current = window.setInterval(() => {
        setDuration((d) => d + 1)
      }, 1000)
    } catch (e) {
      const message = e instanceof Error ? e.message : String(e)
      if (message.toLowerCase().includes('permission') || message.toLowerCase().includes('denied')) {
        setError('Permissão de microfone negada. Habilite no navegador e tente novamente.')
      } else {
        setError('Microfone indisponível. Verifique se outro app não está usando.')
      }
      stopStream()
    }
  }

  function stopRecording() {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
      mediaRecorderRef.current.stop()
    }
  }

  function discard() {
    if (previewUrl) URL.revokeObjectURL(previewUrl)
    setPreviewUrl(null)
    setRecordedBlob(null)
    setStatus('idle')
    setDuration(0)
    setError(null)
  }

  async function sendFile(file: File) {
    setStatus('uploading')
    setError(null)
    try {
      await uploadVoz(osId, file)
      setStatus('processando')
      onProcessing?.()
      // Whisper + LLM together usually finish in 5-15s. We poll the parent
      // for re-fetches at staggered intervals so the user sees the
      // transcrição/descrição appear without manual refresh. Stops after
      // ~30s — at that point if it's still empty something else is wrong
      // and the user can refresh manually.
      const refreshAt = [3000, 8000, 15000, 30000]
      refreshAt.forEach((delay) => {
        window.setTimeout(() => onProcessing?.(), delay)
      })
      // Reset back to idle after a moment so the success state is visible
      window.setTimeout(() => {
        setStatus('idle')
        if (previewUrl) URL.revokeObjectURL(previewUrl)
        setPreviewUrl(null)
        setRecordedBlob(null)
        setDuration(0)
      }, 2500)
    } catch (err) {
      setError(String(err))
      setStatus(recordedBlob ? 'recorded' : 'idle')
    }
  }

  function sendRecorded() {
    if (!recordedBlob) return
    const ext = extForMime(recordedBlob.type)
    const file = new File([recordedBlob], `gravacao-${Date.now()}.${ext}`, {
      type: recordedBlob.type,
    })
    void sendFile(file)
  }

  return (
    <div>
      <input
        ref={fileInputRef}
        type="file"
        accept="audio/*,.ogg,.m4a,.mp3,.wav,.webm"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0]
          if (f) void sendFile(f)
          e.target.value = '' // allow re-uploading the same file
        }}
      />

      {status === 'idle' && (
        <div className="flex gap-2 flex-wrap">
          <button type="button" onClick={startRecording} className="btn btn--primary btn--sm">
            <Icon name="mic" size={14} />
            Gravar áudio
          </button>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="btn btn--ghost btn--sm"
          >
            <Icon name="upload" size={14} />
            Enviar arquivo
          </button>
        </div>
      )}

      {status === 'recording' && (
        <div className="flex items-center gap-3 px-3.5 py-2.5 bg-red-soft border border-red/20 rounded-mk-md flex-wrap">
          <span className="w-2 h-2 rounded-full bg-red animate-pulse shrink-0" />
          <span className="num text-section font-bold text-red-deep min-w-[56px]">
            {fmtTime(duration)}
          </span>
          <span className="text-caption text-ink-8">Gravando…</span>
          <div className="flex-1" />
          <button type="button" onClick={stopRecording} className="btn btn--primary btn--sm">
            <StopIcon />
            Parar
          </button>
        </div>
      )}

      {status === 'recorded' && previewUrl && (
        <div className="flex items-center gap-2 flex-wrap">
          <audio src={previewUrl} controls className="h-8 flex-1 max-w-[280px] min-w-[200px]" />
          <button type="button" onClick={sendRecorded} className="btn btn--primary btn--sm">
            Enviar
          </button>
          <button type="button" onClick={discard} className="btn btn--quiet btn--sm">
            Descartar
          </button>
        </div>
      )}

      {status === 'uploading' && (
        <div className="flex items-center gap-2 text-body text-ink-7 py-2">
          <Spinner size="sm" />
          Enviando áudio…
        </div>
      )}

      {status === 'processando' && (
        <div className="flex items-center gap-2 text-body text-green-deep bg-green-soft px-3 py-2 rounded-mk-md font-medium">
          <Icon name="check" size={14} />
          Áudio enviado · transcrevendo com IA…
        </div>
      )}

      {error && <p className="text-caption text-red mt-2" role="alert" aria-live="polite">{error}</p>}
    </div>
  )
}
