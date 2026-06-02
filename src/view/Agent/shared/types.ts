export interface TraceStep {
  index: number
  kind: 'tool_call' | 'tool_output' | 'message' | 'model_response' | 'raw_event'
  name: string
  atMs: number
  durationMs?: number
  usage?: unknown
  detail?: unknown
}

export interface TokenRequestUsage {
  index: number
  endpoint: string
  inputTokens: number
  outputTokens: number
  totalTokens: number
  cachedTokens: number
  reasoningTokens: number
}

export interface TokenUsageStats {
  requests: number
  inputTokens: number
  outputTokens: number
  totalTokens: number
  cachedTokens: number
  reasoningTokens: number
  uncachedInputTokens: number
  byRequest: TokenRequestUsage[]
}

export interface AgentRunTrace {
  runId: string
  model: string
  instructions: string
  toolNames: string[]
  startedAt: string
  completedAt: string
  durationMs: number
  input: {
    messages: unknown[]
    agent: { name: string; model: string; instructions: string; tools: string[] }
  }
  output: {
    finalOutput: unknown
    items: unknown[]
  }
  steps: TraceStep[]
  usage: TokenUsageStats
  rawProvider: {
    responses: unknown[]
    streamEvents: unknown[]
  }
}

import type { WeatherCardPayload } from './weather'

export interface ImageResultPayload {
  url?: string
  b64?: string
  size: string
  revisedPrompt?: string
}

export type AgentStreamLine =
  | { type: 'text'; delta: string }
  | { type: 'weather_card'; data: WeatherCardPayload }
  | { type: 'image_result'; data: ImageResultPayload }
  | { type: 'trace_step'; step: TraceStep }
  | { type: 'trace_usage'; usage: TokenUsageStats }
  | { type: 'trace_final'; trace: AgentRunTrace }

export type { WeatherCardPayload } from './weather'

export function emptyTokenUsage(): TokenUsageStats {
  return {
    requests: 0,
    inputTokens: 0,
    outputTokens: 0,
    totalTokens: 0,
    cachedTokens: 0,
    reasoningTokens: 0,
    uncachedInputTokens: 0,
    byRequest: [],
  }
}

export function mergeTokenUsage(a: TokenUsageStats, b: TokenUsageStats): TokenUsageStats {
  return {
    requests: a.requests + b.requests,
    inputTokens: a.inputTokens + b.inputTokens,
    outputTokens: a.outputTokens + b.outputTokens,
    totalTokens: a.totalTokens + b.totalTokens,
    cachedTokens: a.cachedTokens + b.cachedTokens,
    reasoningTokens: a.reasoningTokens + b.reasoningTokens,
    uncachedInputTokens: a.uncachedInputTokens + b.uncachedInputTokens,
    byRequest: [...a.byRequest, ...b.byRequest],
  }
}
