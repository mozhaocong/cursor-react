import type { TraceStep } from '@/shared/agentStream'
import { buildToolNameByStepIndex, formatToolFlowDescription } from '@/components/toolMeta'

const TOOL_DISPLAY_NAME: Record<string, string> = {
  get_weather: '天气查询',
  web_search: '联网搜索',
  get_current_time: '查询时间',
  calculate: '数学计算',
}

function toolDisplayName(name: string) {
  return TOOL_DISPLAY_NAME[name] ?? name
}

export type FlowNodeType = 'user' | 'api' | 'tool' | 'tool_result' | 'message' | 'done' | 'pending'

export interface FlowNode {
  id: string
  type: FlowNodeType
  title: string
  description?: string
  icon: string
  color: string
  status: 'finish' | 'process' | 'wait'
  atMs?: number
}

export function buildFlowNodes(
  steps: TraceStep[],
  durationMs: number,
  loading?: boolean
): FlowNode[] {
  const nodes: FlowNode[] = [
    {
      id: 'user',
      type: 'user',
      title: '用户提问',
      description: '消息进入 Agent',
      icon: '👤',
      color: '#1677ff',
      status: 'finish',
      atMs: 0,
    },
  ]

  let apiIndex = 0
  const toolNames = buildToolNameByStepIndex(steps)
  for (const step of steps) {
    if (step.kind === 'model_response' && step.name === 'response.completed') {
      apiIndex += 1
      const usage = step.usage as { total_tokens?: number; totalTokens?: number } | undefined
      const tok = usage?.total_tokens ?? usage?.totalTokens
      nodes.push({
        id: `api-${apiIndex}`,
        type: 'api',
        title: `OpenAI #${apiIndex}`,
        description: tok != null ? `${tok} tokens` : 'responses.create',
        icon: '🧠',
        color: '#722ed1',
        status: 'finish',
        atMs: step.atMs,
      })
    }
    if (step.kind === 'tool_call') {
      const name = toolNames.get(step.index) ?? 'tool'
      nodes.push({
        id: `tool-call-${step.index}`,
        type: 'tool',
        title: toolDisplayName(name),
        description: formatToolFlowDescription(name, 'tool_call'),
        icon: name === 'get_weather' ? '🌤️' : name === 'web_search' ? '🔍' : '⚡',
        color: '#1677ff',
        status: 'finish',
        atMs: step.atMs,
      })
    }
    if (step.kind === 'tool_output') {
      const name = toolNames.get(step.index) ?? 'tool'
      const out = (step.detail as { output?: string })?.output
      const meta = formatToolFlowDescription(name, 'tool_output', out)
      nodes.push({
        id: `tool-out-${step.index}`,
        type: 'tool_result',
        title: `${toolDisplayName(name)} 返回`,
        description: meta,
        icon: '✅',
        color: '#52c41a',
        status: 'finish',
        atMs: step.atMs,
      })
    }
    if (step.kind === 'message') {
      nodes.push({
        id: 'message',
        type: 'message',
        title: '生成回复',
        description: '流式输出',
        icon: '💬',
        color: '#13c2c2',
        status: 'finish',
        atMs: step.atMs,
      })
    }
  }

  if (loading && nodes.length === 1) {
    nodes.push({
      id: 'pending',
      type: 'pending',
      title: '执行中',
      description: '等待模型…',
      icon: '⏳',
      color: '#faad14',
      status: 'process',
    })
  } else if (loading) {
    nodes.push({
      id: 'pending',
      type: 'pending',
      title: '进行中',
      icon: '⏳',
      color: '#faad14',
      status: 'process',
    })
  } else if (nodes.length > 1) {
    nodes.push({
      id: 'done',
      type: 'done',
      title: '完成',
      description: durationMs > 0 ? `${durationMs} ms` : undefined,
      icon: '🎉',
      color: '#52c41a',
      status: 'finish',
      atMs: durationMs,
    })
  }

  return nodes
}
