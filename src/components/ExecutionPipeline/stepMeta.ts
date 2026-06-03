import type { TraceStep } from '@/shared/agentStream'
import {
  formatToolFlowDescription,
  getToolCallSourceHint,
  parseToolMetaFromOutput,
  toolResultPreview,
} from '@/components/toolMeta'

const TOOL_ICONS: Record<string, string> = {
  get_current_time: '🕐',
  calculate: '🧮',
  web_search: '🔍',
  get_weather: '🌤️',
}

const TOOL_DISPLAY_NAME: Record<string, string> = {
  get_weather: '天气查询',
  web_search: '联网搜索',
  get_current_time: '查询时间',
  calculate: '数学计算',
}

export function getStepMeta(step: TraceStep, resolvedToolName?: string) {
  const detail = step.detail as {
    type?: string
    rawItem?: {
      name?: string
      arguments?: string
      callId?: string
      type?: string
    }
    output?: string
    agent?: { name?: string }
  }

  const toolName = resolvedToolName ?? detail?.rawItem?.name
  const icon = stepIcon(step.kind, toolName)

  return {
    icon,
    title: stepTitle(step, toolName),
    subtitle: stepSubtitle(step, detail, toolName),
    color: stepColor(step.kind),
  }
}

function stepIcon(kind: TraceStep['kind'], toolName?: string) {
  if (toolName && TOOL_ICONS[toolName]) return TOOL_ICONS[toolName]
  switch (kind) {
    case 'tool_call':
      return '⚡'
    case 'tool_output':
      return '✅'
    case 'model_response':
      return '🧠'
    case 'message':
      return '💬'
    default:
      return '·'
  }
}

function stepTitle(step: TraceStep, toolName?: string) {
  const label = toolName ? (TOOL_DISPLAY_NAME[toolName] ?? toolName) : 'unknown'
  switch (step.kind) {
    case 'tool_call':
      return `调用工具 · ${label}`
    case 'tool_output': {
      const meta = parseToolMetaFromOutput(
        (step.detail as { output?: string })?.output
      )
      const source = meta?.label ? ` · ${meta.label}` : ''
      return `工具返回 · ${label}${source}`
    }
    case 'model_response':
      return step.name === 'response.completed' ? 'OpenAI API 响应完成' : `模型事件 · ${step.name}`
    case 'message':
      return '生成最终回复'
    default:
      return step.name
  }
}

function stepSubtitle(
  step: TraceStep,
  detail: {
    rawItem?: { arguments?: string; name?: string }
    output?: string
  },
  toolName?: string
) {
  const parts: string[] = [`+${step.atMs} ms`]
  if (step.durationMs != null) parts.push(`耗时 ${step.durationMs} ms`)

  const usage = step.usage as {
    total_tokens?: number
    totalTokens?: number
    input_tokens?: number
    inputTokens?: number
    output_tokens?: number
    outputTokens?: number
  } | null

  if (usage) {
    const total = usage.total_tokens ?? usage.totalTokens
    const inp = usage.input_tokens ?? usage.inputTokens
    const out = usage.output_tokens ?? usage.outputTokens
    if (total != null) parts.push(`${total} tokens`)
    else if (inp != null && out != null) parts.push(`${inp}+${out} tok`)
  }

  if (step.kind === 'tool_call') {
    const hint = getToolCallSourceHint(toolName)
    if (hint) parts.push(`数据源 ${hint}`)
    if (detail?.rawItem?.arguments) parts.push(`参数 ${detail.rawItem.arguments}`)
  }
  if (step.kind === 'tool_output' && detail?.output) {
    const flowDesc = formatToolFlowDescription(toolName, 'tool_output', detail.output)
    if (flowDesc) parts.push(flowDesc)
    else parts.push(toolResultPreview(detail.output, 80))
  }

  return parts.join(' · ')
}

function stepColor(kind: TraceStep['kind']): string {
  switch (kind) {
    case 'tool_call':
      return 'blue'
    case 'tool_output':
      return 'green'
    case 'model_response':
      return 'purple'
    case 'message':
      return 'cyan'
    default:
      return 'gray'
  }
}

export function countModelRequests(steps: TraceStep[]): number {
  return steps.filter((s) => s.kind === 'model_response').length
}
