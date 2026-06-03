// ── Agent 流协议：类型 + 工具函数 ─────────────────────────────────────────────
// 所有消费 NDJSON 流的视图组件（Agent / LangGraph / MultiAgent / ImageGraph / RagGraph / OpenAi）
// 应从此处统一导入，不应从业务视图文件夹互相引用。

// ── Trace 步骤 ────────────────────────────────────────────────────────────────

export interface TraceStep {
  index: number
  kind: 'tool_call' | 'tool_output' | 'message' | 'model_response' | 'raw_event'
  name: string
  atMs: number
  durationMs?: number
  usage?: unknown
  detail?: unknown
}

// ── Token 用量统计 ────────────────────────────────────────────────────────────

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

// ── 完整 Trace ────────────────────────────────────────────────────────────────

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

// ── 图片结果 ──────────────────────────────────────────────────────────────────

export interface ImageResultPayload {
  url?: string
  b64?: string
  size: string
  revisedPrompt?: string
}

// ── 文件导出结果 ──────────────────────────────────────────────────────────────

export interface FileResultPayload {
  /** 文件名（含扩展名），如 report.md、project.zip */
  filename: string
  /** 文件内容：文本文件为原文，zip 为 base64 */
  content: string
  /** MIME 类型，如 text/markdown、application/zip */
  mimeType: string
  /** 内容字节大小 */
  size: number
  /** 内容编码，默认 text；zip 压缩包为 base64 */
  encoding?: 'text' | 'base64'
  /** 压缩包内文件数量（仅文件夹导出） */
  fileCount?: number
  /** 压缩包内文件路径列表（仅文件夹导出，用于 UI 预览） */
  entries?: string[]
}

// ── 天气卡片 ──────────────────────────────────────────────────────────────────

export interface WeatherDailyEntry {
  date: string
  dayLabel: string
  high: number
  low: number
  condition: string
  icon: string
}

export interface WeatherHourlyEntry {
  time: string
  label: string
  temp: number
}

export interface WeatherCardPayload {
  city: string
  region?: string
  country?: string
  timezone: string
  unit: 'celsius' | 'fahrenheit'
  current: {
    temp: number
    condition: string
    icon: string
    weatherCode: number
  }
  daily: WeatherDailyEntry[]
  hourly: WeatherHourlyEntry[]
}

// ── NDJSON 流事件联合类型 ──────────────────────────────────────────────────────

export type AgentStreamLine =
  | { type: 'text'; delta: string }
  | { type: 'weather_card'; data: WeatherCardPayload }
  | { type: 'image_result'; data: ImageResultPayload }
  | { type: 'file_result'; data: FileResultPayload }
  | { type: 'trace_step'; step: TraceStep }
  | { type: 'trace_usage'; usage: TokenUsageStats }
  | { type: 'trace_final'; trace: AgentRunTrace }
