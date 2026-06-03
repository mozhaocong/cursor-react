import { Tag, Typography } from 'antd'
import { memo, useMemo } from 'react'

import type { AgentRunTrace, TraceStep } from '@/shared/agentStream'
import { buildFlowNodes } from './flowNodes'
import style from './HorizontalFlowChart.module.less'

const { Text } = Typography

const HorizontalFlowChart = ({
  trace,
  steps,
  loading,
  compact,
}: {
  trace: AgentRunTrace | null
  steps: TraceStep[]
  loading?: boolean
  compact?: boolean
}) => {
  const nodes = useMemo(
    () => buildFlowNodes(trace?.steps ?? steps, trace?.durationMs ?? 0, loading),
    [trace, steps, loading]
  )

  if (nodes.length === 0) {
    return <Text type="secondary">暂无流程数据</Text>
  }

  return (
    <div className={compact ? `${style.wrap} ${style.compact}` : style.wrap}>
      {!compact && (
        <Text type="secondary" className={style.legend}>
          从左到右为一次提问的完整执行顺序；带 ⚡ 为工具，🧠 为 OpenAI API 请求
        </Text>
      )}
      <div className={style.track}>
        {nodes.map((node, index) => (
          <div key={node.id} className={style.segment}>
            <div
              className={[
                style.node,
                style[`node_${node.type}`],
                node.status === 'process' ? style.nodeActive : '',
              ]
                .filter(Boolean)
                .join(' ')}
              style={{ borderColor: node.color }}
            >
              <span className={style.nodeIcon}>{node.icon}</span>
              <div className={style.nodeBody}>
                <Text strong className={style.nodeTitle}>
                  {node.title}
                </Text>
                {node.description && (
                  <Text type="secondary" className={style.nodeDesc}>
                    {node.description}
                  </Text>
                )}
                {node.atMs != null && node.type !== 'user' && (
                  <Tag bordered={false} className={style.nodeTag}>
                    +{node.atMs}ms
                  </Tag>
                )}
              </div>
              {node.status === 'process' && <span className={style.pulse} />}
            </div>
            {index < nodes.length - 1 && (
              <div className={style.arrow} aria-hidden>
                <span className={style.arrowLine} />
                <span className={style.arrowHead}>›</span>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}

export default memo(HorizontalFlowChart)
