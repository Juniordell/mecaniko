'use client'

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:8000'

type SSEEvent =
  | { type: 'token'; data: { token: string } }
  | { type: 'done'; data: Record<string, unknown> }
  | { type: 'trace'; data: import('./types').TraceEvent }
  | { type: 'error'; data: { message: string } }

export async function* streamChat(
  question: string,
  signal?: AbortSignal,
): AsyncGenerator<SSEEvent> {
  const resp = await fetch(`${API_URL}/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ question }),
    signal,
  })

  if (!resp.ok || !resp.body) {
    throw new Error(`HTTP ${resp.status}`)
  }

  const reader = resp.body.getReader()
  const decoder = new TextDecoder()
  let buffer = ''

  while (true) {
    const { done, value } = await reader.read()
    if (done) break
    buffer += decoder.decode(value, { stream: true })
    const lines = buffer.split('\n')
    buffer = lines.pop() ?? ''

    let eventType = ''
    for (const line of lines) {
      if (line.startsWith('event: ')) {
        eventType = line.slice(7).trim()
      } else if (line.startsWith('data: ')) {
        const raw = line.slice(6).trim()
        try {
          const data = JSON.parse(raw)
          if (eventType) yield { type: eventType, data } as SSEEvent
        } catch {
          // skip malformed lines
        }
        eventType = ''
      }
    }
  }
}
