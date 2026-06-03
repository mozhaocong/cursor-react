import { Progress, Table, Tag } from 'antd'
import { memo } from 'react'

import type { TokenUsageStats } from '@/shared/agentStream'
import style from './TokenUsageCard.module.less'

const fmt = (n: number) => n.toLocaleString('zh-CN')

const TokenUsageCard = ({
  usage,
  title = 'Token 用量',
  compact = false,
}: {
  usage: TokenUsageStats
  title?: string
  compact?: boolean
}) => {
  const inputPct =
    usage.totalTokens > 0 ? Math.round((usage.inputTokens / usage.totalTokens) * 100) : 0

  const columns = [
    { title: '#', dataIndex: 'index', width: 36 },
    { title: '接口', dataIndex: 'endpoint', ellipsis: true },
    { title: '输入', dataIndex: 'inputTokens', width: 64, render: (v: number) => fmt(v) },
    { title: '输出', dataIndex: 'outputTokens', width: 64, render: (v: number) => fmt(v) },
    { title: '合计', dataIndex: 'totalTokens', width: 64, render: (v: number) => fmt(v) },
    {
      title: '缓存',
      dataIndex: 'cachedTokens',
      width: 56,
      render: (v: number) => (v > 0 ? fmt(v) : '—'),
    },
    {
      title: '推理',
      dataIndex: 'reasoningTokens',
      width: 56,
      render: (v: number) => (v > 0 ? fmt(v) : '—'),
    },
  ]

  return (
    <div className={style.card}>
      <div className={style.title}>{title}</div>
      <div className={style.grid}>
        <div className={style.stat}>
          <span className={style.statLabel}>总 Token</span>
          <span className={style.statValue}>{fmt(usage.totalTokens)}</span>
        </div>
        <div className={style.stat}>
          <span className={style.statLabel}>输入</span>
          <span className={style.statValue}>{fmt(usage.inputTokens)}</span>
        </div>
        <div className={style.stat}>
          <span className={style.statLabel}>输出</span>
          <span className={style.statValue}>{fmt(usage.outputTokens)}</span>
        </div>
        <div className={style.stat}>
          <span className={style.statLabel}>请求数</span>
          <span className={style.statValue}>{usage.requests}</span>
        </div>
      </div>
      {!compact && (
        <>
          <div className={style.tags}>
            <Tag color="blue">缓存命中 {fmt(usage.cachedTokens)}</Tag>
            <Tag color="purple">未缓存输入 {fmt(usage.uncachedInputTokens)}</Tag>
            {usage.reasoningTokens > 0 && (
              <Tag color="gold">推理 {fmt(usage.reasoningTokens)}</Tag>
            )}
          </div>
          <div className={style.barLabel}>
            输入 {inputPct}% · 输出 {100 - inputPct}%
          </div>
          <Progress
            percent={inputPct}
            showInfo={false}
            strokeColor="#1677ff"
            trailColor="#52c41a"
            size="small"
          />
          {usage.byRequest.length > 0 && (
            <Table
              className={style.table}
              size="small"
              pagination={false}
              rowKey="index"
              columns={columns}
              dataSource={usage.byRequest}
              scroll={{ x: 360 }}
            />
          )}
        </>
      )}
    </div>
  )
}

export default memo(TokenUsageCard)
