import { Steps, Typography } from 'antd'
import { memo, useMemo } from 'react'

import type { AgentRunTrace, TraceStep } from '@/shared/agentStream'
import { buildFlowNodes } from './flowNodes'
import style from './FlowOverview.module.less'

const { Text } = Typography

const FlowOverview = ({
  trace,
  steps,
  loading,
}: {
  trace: AgentRunTrace | null
  steps: TraceStep[]
  loading?: boolean
}) => {
  const flowItems = useMemo(() => {
    const nodes = buildFlowNodes(trace?.steps ?? steps, trace?.durationMs ?? 0, loading)
    return nodes.map((n) => ({
      title: n.title,
      description: n.description,
      status:
        loading && n.status === 'process'
          ? ('process' as const)
          : n.status === 'finish'
            ? ('finish' as const)
            : ('wait' as const),
    }))
  }, [trace, steps, loading])

  const current = loading ? Math.max(0, flowItems.length - 2) : flowItems.length - 1

  return (
    <div className={style.overview}>
      <Text type="secondary" className={style.hint}>
        一次提问通常 = 多次 API（先决定调工具，再据结果回答）
      </Text>
      <Steps
        size="small"
        direction="vertical"
        current={current}
        items={flowItems.map((item) => ({
          title: item.title,
          description: item.description,
          status: loading && item.status === 'process' ? 'process' : item.status ?? 'finish',
        }))}
      />
    </div>
  )
}

export default memo(FlowOverview)
