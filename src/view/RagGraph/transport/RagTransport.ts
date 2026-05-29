import type { AgentRunTrace, TokenUsageStats, TraceStep } from '@/view/Agent/shared'

export interface RetrievedDoc {
  id: string | number
  score: number
  text: string
  metadata: Record<string, unknown>
}

export interface RagMessage {
  id: string
  role: 'user' | 'assistant'
  text: string
  docs?: RetrievedDoc[]
}

export interface RagStreamCallbacks {
  onText: (delta: string) => void
  onTraceStep: (step: TraceStep) => void
  onTraceUsage: (usage: TokenUsageStats) => void
  onTrace: (trace: AgentRunTrace) => void
  onRetrieve: (docs: RetrievedDoc[]) => void
  onDone: () => void
  onError: (msg: string) => void
}

type NdjsonLine =
  | { type: 'text'; delta: string }
  | { type: 'trace_step'; step: TraceStep }
  | { type: 'trace_usage'; usage: TokenUsageStats }
  | { type: 'trace_final'; trace: AgentRunTrace }

export async function streamRagGraph(
  api: string,
  body: {
    messages: { role: string; parts: { type: string; text: string }[] }[]
    collectionName: string
    limit?: number
    scoreThreshold?: number
  },
  callbacks: RagStreamCallbacks,
  signal?: AbortSignal,
) {
  const res = await fetch(api, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    signal,
  })

  if (!res.ok) {
    const err = await res.text()
    callbacks.onError(err || `HTTP ${res.status}`)
    return
  }

  const reader = res.body?.getReader()
  if (!reader) return

  const decoder = new TextDecoder()
  let buffer = ''

  while (true) {
    const { done, value } = await reader.read()
    if (done) break

    buffer += decoder.decode(value, { stream: true })
    const lines = buffer.split('\n')
    buffer = lines.pop() ?? ''

    for (const line of lines) {
      const trimmed = line.trim()
      if (!trimmed) continue
      try {
        const parsed = JSON.parse(trimmed) as NdjsonLine
        if (parsed.type === 'text') {
          callbacks.onText(parsed.delta)
        } else if (parsed.type === 'trace_step') {
          callbacks.onTraceStep(parsed.step)
          if (
            parsed.step.name === 'qdrant_retrieve' &&
            parsed.step.kind === 'tool_output'
          ) {
            const docs = (parsed.step.detail as { docs?: RetrievedDoc[] })?.docs ?? []
            callbacks.onRetrieve(docs)
          }
        } else if (parsed.type === 'trace_usage') {
          callbacks.onTraceUsage(parsed.usage)
        } else if (parsed.type === 'trace_final') {
          callbacks.onTrace(parsed.trace)
        }
      } catch {
        /* ignore malformed lines */
      }
    }
  }

  callbacks.onDone()
}
