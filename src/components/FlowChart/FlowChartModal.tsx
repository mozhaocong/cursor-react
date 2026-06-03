import { ApartmentOutlined } from '@ant-design/icons'
import { Button, Modal, Space, Tag } from 'antd'
import { memo, useState } from 'react'

import type { AgentRunTrace, TraceStep } from '@/shared/agentStream'
import { countModelRequests } from '@/components/ExecutionPipeline'
import HorizontalFlowChart from './HorizontalFlowChart'
import style from './FlowChartModal.module.less'

const FlowChartModal = ({
  trace,
  steps,
  loading,
  size = 'small',
  block,
}: {
  trace: AgentRunTrace | null
  steps: TraceStep[]
  loading?: boolean
  size?: 'small' | 'middle'
  block?: boolean
}) => {
  const [open, setOpen] = useState(false)
  const hasFlow = steps.length > 0 || !!trace
  const apiCount = trace ? countModelRequests(trace.steps) : countModelRequests(steps)

  return (
    <>
      <Button
        type="default"
        size={size}
        icon={<ApartmentOutlined />}
        disabled={!hasFlow && !loading}
        loading={loading && steps.length === 0}
        onClick={() => setOpen(true)}
        block={block}
        className={style.btn}
      >
        流程图
      </Button>

      <Modal
        title="执行流程图"
        open={open}
        onCancel={() => setOpen(false)}
        footer={
          <Button type="primary" onClick={() => setOpen(false)}>
            关闭
          </Button>
        }
        width="min(960px, 92vw)"
        destroyOnHidden
        classNames={{ body: style.modalBody }}
      >
        {trace && (
          <Space wrap className={style.meta}>
            <Tag>{trace.model}</Tag>
            <Tag color="orange">{trace.durationMs} ms</Tag>
            <Tag color="geekblue">{trace.usage.totalTokens} tokens</Tag>
            {apiCount > 0 && <Tag color="purple">{apiCount} 次 API</Tag>}
          </Space>
        )}
        <HorizontalFlowChart trace={trace} steps={steps} loading={loading} />
      </Modal>
    </>
  )
}

export default memo(FlowChartModal)
