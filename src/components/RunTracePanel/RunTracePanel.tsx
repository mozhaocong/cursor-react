import {
  ApiOutlined,
  CodeOutlined,
  DeploymentUnitOutlined,
  DollarOutlined,
  InboxOutlined,
} from '@ant-design/icons'
import { Card, Space, Tabs, Tag, Typography } from 'antd'
import { memo } from 'react'

import { ExecutionPipeline, countModelRequests } from '@/components/ExecutionPipeline'
import { FlowChartModal, FlowOverview } from '@/components/FlowChart'
import { JsonViewer } from '@/components/JsonViewer'
import { TokenUsageCard } from '@/components/TokenUsageCard'
import type { AgentRunTrace, TokenUsageStats, TraceStep } from '@/shared/agentStream'
import { emptyTokenUsage } from '@/shared/agentStream'
import style from './RunTracePanel.module.less'

const { Text } = Typography

const RunTracePanel = ({
  trace,
  liveSteps,
  liveUsage,
  sessionUsage,
  loading,
}: {
  trace: AgentRunTrace | null
  liveSteps: TraceStep[]
  liveUsage: TokenUsageStats | null
  sessionUsage: TokenUsageStats
  loading?: boolean
}) => {
  const steps = trace?.steps ?? liveSteps
  const roundUsage = trace?.usage ?? liveUsage ?? emptyTokenUsage()
  const hasAnyUsage = roundUsage.totalTokens > 0 || sessionUsage.totalTokens > 0

  if (!trace && steps.length === 0 && !hasAnyUsage) {
    return (
      <div className={style.empty}>
        <DeploymentUnitOutlined className={style.emptyIcon} />
        <p>发送消息后，此处展示完整执行链路</p>
        <Text type="secondary">包含 API 请求、工具调用、Token 与原始数据</Text>
      </div>
    )
  }

  const apiCount = trace ? countModelRequests(trace.steps) : countModelRequests(liveSteps)

  const tabItems = [
    {
      key: 'pipeline',
      label: (
        <span>
          <DeploymentUnitOutlined /> 执行链路
        </span>
      ),
      children: (
        <Space direction="vertical" size="middle" style={{ width: '100%' }}>
          <Card
            size="small"
            className={style.card}
            title="流程概览"
            extra={
              <FlowChartModal trace={trace} steps={steps} loading={loading} size="small" />
            }
          >
            <FlowOverview trace={trace} steps={steps} loading={loading} />
          </Card>
          <Card
            size="small"
            className={style.card}
            title="步骤时间线"
            extra={
              apiCount > 0 ? (
                <Tag icon={<ApiOutlined />} color="purple">
                  {apiCount} 次 API
                </Tag>
              ) : null
            }
          >
            <ExecutionPipeline steps={steps} loading={loading} />
          </Card>
        </Space>
      ),
    },
    {
      key: 'token',
      label: (
        <span>
          <DollarOutlined /> Token
        </span>
      ),
      children: (
        <Space direction="vertical" size="small" style={{ width: '100%' }}>
          <TokenUsageCard
            usage={roundUsage}
            title={trace ? '本轮 Token' : '进行中 Token'}
            compact={!trace && !!liveUsage}
          />
          {sessionUsage.totalTokens > 0 && (
            <TokenUsageCard usage={sessionUsage} title="会话累计" compact />
          )}
        </Space>
      ),
    },
    ...(trace
      ? [
          {
            key: 'input',
            label: (
              <span>
                <InboxOutlined /> 输入
              </span>
            ),
            children: (
              <>
                <Text type="secondary" className={style.hint}>
                  消息历史 + Agent 配置（发送到 LLM 的完整上下文）
                </Text>
                <JsonViewer data={trace.input} collapsed={2} />
              </>
            ),
          },
          {
            key: 'output',
            label: (
              <span>
                <CodeOutlined /> 输出
              </span>
            ),
            children: (
              <>
                <Tag color="blue">finalOutput</Tag>
                <JsonViewer data={trace.output.finalOutput} collapsed={1} />
                <Tag color="purple" style={{ marginTop: 8 }}>
                  items · {trace.output.items.length}
                </Tag>
                <JsonViewer data={trace.output.items} collapsed={1} />
              </>
            ),
          },
          {
            key: 'raw',
            label: (
              <span>
                <ApiOutlined /> 原始数据
              </span>
            ),
            children: (
              <>
                <Tag color="green">responses · {trace.rawProvider.responses.length}</Tag>
                <JsonViewer data={trace.rawProvider.responses} collapsed={1} />
                <Tag color="cyan" style={{ marginTop: 8 }}>
                  streamEvents · {trace.rawProvider.streamEvents.length}
                </Tag>
                <JsonViewer data={trace.rawProvider.streamEvents} collapsed={2} />
              </>
            ),
          },
        ]
      : []),
  ]

  return (
    <div className={style.panel}>
      {trace && (
        <div className={style.metaBar}>
          <Tag>{trace.model}</Tag>
          <Tag color="orange">{trace.durationMs} ms</Tag>
          <Tag color="geekblue">{trace.usage.totalTokens} tok</Tag>
        </div>
      )}
      <Tabs size="small" defaultActiveKey="pipeline" items={tabItems} className={style.tabs} />
    </div>
  )
}

export default memo(RunTracePanel)
