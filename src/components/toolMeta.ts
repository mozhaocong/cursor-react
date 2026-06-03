/** 与后端 toolResultMeta 对齐，用于流程图 / Trace 展示数据来源 */

import type { TraceStep } from '@/shared/agentStream'

export interface ToolResultMeta {
  provider: string
  label: string
  searchFallback?: boolean
  primarySearchProvider?: string
  tavilyFilter?: {
    enabled: boolean
    truncatedFields: number
    maskedOccurrences: number
  }
}

const TOOL_CALL_SOURCE_HINT: Record<string, string> = {
  get_weather: 'Open-Meteo 气象 API',
  web_search: '联网搜索（见返回节点提供商）',
  get_current_time: '本地系统时间',
  calculate: '本地计算',
}

export function getToolCallSourceHint(toolName: string | undefined): string | undefined {
  if (!toolName) return undefined
  return TOOL_CALL_SOURCE_HINT[toolName]
}

export function parseToolMetaFromOutput(output: unknown): ToolResultMeta | null {
  if (output == null) return null
  const raw = typeof output === 'string' ? output : String(output)
  try {
    const parsed = JSON.parse(raw) as {
      _toolMeta?: ToolResultMeta
      _weatherCard?: boolean
    }
    if (parsed._toolMeta?.label) return parsed._toolMeta
    if (parsed._weatherCard) {
      return { provider: 'open-meteo', label: 'Open-Meteo 气象 API' }
    }
  } catch {
    /* 纯文本 */
  }
  if (raw.includes('【Tavily')) {
    return { provider: 'tavily', label: 'Tavily Search' }
  }
  if (raw.includes('【QuickRouter') || raw.includes('quickrouter')) {
    return { provider: 'quickrouter', label: 'QuickRouter 联网搜索' }
  }
  return null
}

export function toolResultPreview(output: unknown, maxLen = 80): string {
  if (output == null) return ''
  const raw = typeof output === 'string' ? output : String(output)
  try {
    const parsed = JSON.parse(raw) as { content?: string; summary?: string }
    if (typeof parsed.content === 'string') {
      return truncate(parsed.content, maxLen)
    }
    if (typeof parsed.summary === 'string') {
      return truncate(parsed.summary, maxLen)
    }
  } catch {
    /* fall through */
  }
  return truncate(raw, maxLen)
}

function truncate(s: string, maxLen: number) {
  return s.length > maxLen ? `${s.slice(0, maxLen)}…` : s
}

export function inferToolNameFromOutput(output: unknown): string | undefined {
  const meta = parseToolMetaFromOutput(output)
  if (!meta) return undefined
  if (meta.provider === 'open-meteo') return 'get_weather'
  if (['quickrouter', 'tavily'].includes(meta.provider)) return 'web_search'
  return undefined
}

/** 根据 callId 关联 tool_call → tool_output，得到每步的真实工具名 */
export function buildToolNameByStepIndex(steps: TraceStep[]): Map<number, string> {
  const byCallId = new Map<string, string>()
  const result = new Map<number, string>()

  for (const step of steps) {
    const detail = step.detail as {
      rawItem?: { name?: string; callId?: string; id?: string }
      output?: string
    }

    if (step.kind === 'tool_call') {
      const name = detail?.rawItem?.name ?? 'tool'
      const callId = detail?.rawItem?.callId ?? detail?.rawItem?.id
      if (callId) byCallId.set(callId, name)
      result.set(step.index, name)
    }

    if (step.kind === 'tool_output') {
      const callId = detail?.rawItem?.callId ?? detail?.rawItem?.id
      const name =
        (callId ? byCallId.get(callId) : undefined) ??
        inferToolNameFromOutput(detail?.output) ??
        'tool'
      result.set(step.index, name)
    }
  }

  return result
}

export function formatToolFlowDescription(
  toolName: string | undefined,
  kind: 'tool_call' | 'tool_output',
  output?: unknown
): string | undefined {
  if (kind === 'tool_call') {
    const hint = getToolCallSourceHint(toolName)
    return hint ?? '调用工具'
  }
  const meta = parseToolMetaFromOutput(output)
  const preview = toolResultPreview(output, 48)
  if (meta) {
    const filterNote =
      meta.searchFallback
        ? ' · QuickRouter兜底'
        : meta.tavilyFilter?.enabled &&
            (meta.tavilyFilter.truncatedFields > 0 || meta.tavilyFilter.maskedOccurrences > 0)
          ? ` · 过滤层(截断${meta.tavilyFilter.truncatedFields}/遮蔽${meta.tavilyFilter.maskedOccurrences})`
          : meta.tavilyFilter?.enabled
            ? ' · 已过滤'
            : ''
    return preview
      ? `${meta.label}${filterNote} · ${preview}`
      : `${meta.label}${filterNote}`
  }
  return preview || '执行完成'
}
