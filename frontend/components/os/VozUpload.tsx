'use client'

import { useEffect, useRef, useState } from 'react'
import { uploadVoz } from '@/lib/api'

type Status = 'idle' | 'recording' | 'recorded' | 'uploading' | 'processando'

interface VozUploadProps {
  osId: string
  onProcessing?: () => void
}

const MicIcon = () => (
  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z" />
    <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
    <line x1="12" y1="19" x2="12" y2="23" />
    <line x1="8" y1="23" x2="16" y2="23" />
  </svg>
)

const StopIcon = () => (
  <svg width="11" height="11" viewBox="0 0 12 12" fill="currentColor">
    <rect x="2" y="2" width="8" height="8" rx="1" />
  </svg>
)

const UploadIcon = () => (
  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
    <polyline points="17 8 12 3 7 8" />
    <line x1="12" y1="3" x2="12" y2="15" />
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
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button type="button" onClick={startRecording} className="btn btn--primary btn--sm">
            <MicIcon />
            Gravar áudio
          </button>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="btn btn--ghost btn--sm"
          >
            <UploadIcon />
            Enviar arquivo
          </button>
        </div>
      )}

      {status === 'recording' && (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 12,
            padding: '10px 14px',
            background: 'var(--red-soft)',
            border: '1px solid rgba(220,38,38,0.2)',
            borderRadius: 7,
            flexWrap: 'wrap',
          }}
        >
          <span
            style={{
              width: 8,
              height: 8,
              borderRadius: '50%',
              background: 'var(--red)',
              animation: 'pulse 1s ease-in-out infinite',
              flexShrink: 0,
            }}
          />
          <span
            className="num"
            style={{ fontSize: 14, fontWeight: 700, color: 'var(--red-deep)', minWidth: 56 }}
          >
            {fmtTime(duration)}
          </span>
          <span style={{ fontSize: 12.5, color: 'var(--ink-8)' }}>Gravando…</span>
          <div style={{ flex: 1 }} />
          <button type="button" onClick={stopRecording} className="btn btn--primary btn--sm">
            <StopIcon />
            Parar
          </button>
        </div>
      )}

      {status === 'recorded' && previewUrl && (
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <audio
            src={previewUrl}
            controls
            style={{ maxWidth: 280, height: 32, flex: 1, minWidth: 200 }}
          />
          <button type="button" onClick={sendRecorded} className="btn btn--primary btn--sm">
            Enviar
          </button>
          <button type="button" onClick={discard} className="btn btn--quiet btn--sm">
            Descartar
          </button>
        </div>
      )}

      {status === 'uploading' && (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            fontSize: 13,
            color: 'var(--ink-7)',
            padding: '8px 0',
          }}
        >
          <span
            style={{
              display: 'inline-block',
              width: 12,
              height: 12,
              border: '2px solid rgba(0,0,0,0.1)',
              borderTopColor: 'var(--ink-7)',
              borderRadius: '50%',
              animation: 'spin 0.6s linear infinite',
            }}
          />
          Enviando áudio…
        </div>
      )}

      {status === 'processando' && (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            fontSize: 13,
            color: 'var(--green-deep)',
            background: 'var(--green-soft)',
            padding: '8px 12px',
            borderRadius: 6,
            fontWeight: 500,
          }}
        >
          <svg width="13" height="13" viewBox="0 0 12 12" fill="none">
            <path
              d="M2.5 6.2L5 8.7L9.5 4"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
          Áudio enviado · transcrevendo com IA…
        </div>
      )}

      {error && (
        <p style={{ fontSize: 12, color: 'var(--red)', marginTop: 8 }}>{error}</p>
      )}
    </div>
  )
}
