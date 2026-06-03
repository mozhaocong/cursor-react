import {
  ApiOutlined,
  CheckCircleOutlined,
  CloudOutlined,
  CommentOutlined,
  ThunderboltOutlined,
} from '@ant-design/icons'
import { Collapse, Tag, Timeline, Typography } from 'antd'
import { memo, type ReactNode } from 'react'

import { JsonViewer } from '@/components/JsonViewer'
import { buildToolNameByStepIndex } from '@/components/toolMeta'
import type { TraceStep } from '@/shared/agentStream'
import { getStepMeta } from './stepMeta'
import style from './ExecutionPipeline.module.less'

const { Text } = Typography

const TIMELINE_ICONS: Record<string, ReactNode> = {
  tool_call: <ThunderboltOutlined />,
  tool_output: <CheckCircleOutlined />,
  model_response: <ApiOutlined />,
  message: <CommentOutlined />,
  raw_event: <CloudOutlined />,
}

function filterDisplaySteps(steps: TraceStep[]) {
  return steps.filter(
    (s) =>
      s.kind !== 'raw_event' &&
      !(s.kind === 'model_response' && s.name !== 'response.completed')
  )
}

const ExecutionPipeline = ({
  steps,
  loading,
}: {
  steps: TraceStep[]
  loading?: boolean
}) => {
  const displaySteps = filterDisplaySteps(steps)
  const toolNames = buildToolNameByStepIndex(steps)

  if (displaySteps.length === 0 && !loading) {
    return <Text type="secondary">暂无执行步骤</Text>
  }

  return (
    <Timeline
      className={style.pipeline}
      mode="left"
      pending={loading ? '执行中…' : false}
      items={displaySteps.map((step) => {
        const meta = getStepMeta(step, toolNames.get(step.index))
        return {
          color: meta.color,
          dot: TIMELINE_ICONS[step.kind] ?? undefined,
          label: (
            <span className={style.time}>
              {step.atMs}
              <span className={style.timeUnit}>ms</span>
            </span>
          ),
          children: (
            <div className={style.item}>
              <div className={style.head}>
                <span className={style.icon}>{meta.icon}</span>
                <Text strong className={style.stepTitle}>
                  {meta.title}
                </Text>
                <Tag color={meta.color} bordered={false}>
                  #{step.index}
                </Tag>
              </div>
              <Text type="secondary" className={style.sub}>
                {meta.subtitle}
              </Text>
              {step.detail != null && (
                <Collapse
                  ghost
                  size="small"
                  className={style.collapse}
                  items={[
                    {
                      key: 'detail',
                      label: '查看详情',
                      children: <JsonViewer data={step.detail} collapsed={1} />,
                    },
                  ]}
                />
              )}
            </div>
          ),
        }
      })}
    />
  )
}

export default memo(ExecutionPipeline)
