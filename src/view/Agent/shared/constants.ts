import { API } from '@/shared/api'
export { getMessageText } from '@/shared/utils'

export const AGENT_TOOLS = [
  { icon: '🕐', name: '查询时间', desc: '获取当前日期和时间', example: '现在是几点？' },
  { icon: '🧮', name: '数学计算', desc: '计算复杂数学表达式', example: '帮我计算 (128 * 37 + 456) / 12' },
  { icon: '🌤️', name: '天气查询', desc: '多日预报与温度曲线', example: '广州今天天气怎么样？' },
] as const

export const AGENT_API_URL = API.agent
export const AGENT_META_URL = API.agentMeta
