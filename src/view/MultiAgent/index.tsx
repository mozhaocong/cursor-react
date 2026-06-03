import { useChat } from '@ai-sdk/react'
import { Button, Input, Tag } from 'antd'
import { memo, useEffect, useMemo, useRef, useState } from 'react'
import ReactMarkdown from 'react-markdown'

import {
  emptyTokenUsage,
  mergeTokenUsage,
  type AgentRunTrace,
  type TokenUsageStats,
  type TraceStep,
} from '@/shared/agentStream'
import { AgentDebugChatTransport } from '@/shared/transport'
import { RunTracePanel } from '@/components/RunTracePanel'
import { getMessageText } from '@/shared/utils'
import { API } from '@/shared/api'
import style from './index.module.less'

const { TextArea } = Input

const MULTI_AGENT_API_URL = API.multiAgent

/** Multi-Agent 示例演示场景 */
const DEMO_CASES = [
  {
    icon: '🧮',
    label: '数学专家',
    example: '帮我计算 (128 * 37 + 456) / 12',
    desc: '分诊助手 → 数学专家',
  },
  {
    icon: '🕐',
    label: '时间助手',
    example: '现在是几点？',
    desc: '分诊助手 → 时间助手',
  },
  {
    icon: '🤖',
    label: '通用回答',
    example: 'Multi-Agent 和普通 Agent 有什么区别？',
    desc: '分诊助手直接回答',
  },
] as const

const MultiAgent = () => {
  const [trace, setTrace] = useState<AgentRunTrace | null>(null)
  const [liveSteps, setLiveSteps] = useState<TraceStep[]>([])
  const [liveUsage, setLiveUsage] = useState<TokenUsageStats | null>(null)
  const [sessionUsage, setSessionUsage] = useState<TokenUsageStats>(emptyTokenUsage())

  const transport = useMemo(
    () =>
      new AgentDebugChatTransport({
        api: MULTI_AGENT_API_URL,
        onTrace: (t) => {
          setTrace(t)
          setLiveSteps(t.steps)
          setLiveUsage(t.usage)
          setSessionUsage((prev) => mergeTokenUsage(prev, t.usage))
        },
        onTraceStep: (step) => setLiveSteps((prev) => [...prev, step]),
        onTraceUsage: (usage) => setLiveUsage(usage),
      }),
    []
  )

  const { messages, sendMessage, status, error } = useChat({ transport })

  const [input, setInput] = useState('')
  const bottomRef = useRef<HTMLDivElement>(null)
  const isLoading = status === 'submitted' || status === 'streaming'

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  const submit = (text?: string) => {
    const msg = (text ?? input).trim()
    if (!msg || isLoading) return
    setLiveSteps([])
    setLiveUsage(null)
    setTrace(null)
    sendMessage({ text: msg })
    setInput('')
  }

  const onKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      submit()
    }
  }

  const lastIsUser = messages.at(-1)?.role === 'user'
  const hasMessages = messages.length > 0

  return (
    <div className={style.page}>
      {/* 顶部栏 */}
      <div className={style.header}>
        <div className={style.headerLeft}>
          <span className={style.headerDot} />
          <span className={style.headerTitle}>Multi-Agent</span>
          <Tag color="purple">分诊路由</Tag>
          {isLoading && liveSteps.length > 0 && (
            <Tag color="processing">{liveSteps.length} 步</Tag>
          )}
          {(liveUsage?.totalTokens ?? trace?.usage.totalTokens ?? 0) > 0 && (
            <Tag color="geekblue">
              本轮 {(liveUsage ?? trace?.usage)?.totalTokens.toLocaleString('zh-CN')} tok
            </Tag>
          )}
          {sessionUsage.totalTokens > 0 && (
            <Tag color="default">
              累计 {sessionUsage.totalTokens.toLocaleString('zh-CN')} tok
            </Tag>
          )}
        </div>
        <div className={style.headerRight}>
          <span className={style.headerSub}>分诊助手 → 数学专家 / 时间助手</span>
        </div>
      </div>

      <div className={style.body}>
        <div className={style.messages}>
          {!hasMessages && (
            <div className={style.welcome}>
              {/* 架构图 */}
              <div className={style.archDiagram}>
                <div className={style.archNode + ' ' + style.archEntry}>
                  🤖 分诊助手
                  <span className={style.archLabel}>入口 · 路由</span>
                </div>
                <div className={style.archArrows}>
                  <div className={style.archArrow}>
                    <span className={style.archLine} />
                    <div className={style.archNode + ' ' + style.archExpert}>
                      🧮 数学专家
                      <span className={style.archLabel}>calculate</span>
                    </div>
                  </div>
                  <div className={style.archArrow}>
                    <span className={style.archLine} />
                    <div className={style.archNode + ' ' + style.archExpert}>
                      🕐 时间助手
                      <span className={style.archLabel}>get_current_time</span>
                    </div>
                  </div>
                </div>
              </div>

              <p className={style.welcomeDesc}>
                <b>分诊助手</b>是入口 Agent，它分析你的问题后通过{' '}
                <code>handoff</code> 将任务路由给最合适的专家 Agent。
              </p>

              <div className={style.demoGrid}>
                {DEMO_CASES.map((c) => (
                  <button key={c.example} className={style.demoCard} onClick={() => submit(c.example)}>
                    <span className={style.demoIcon}>{c.icon}</span>
                    <div className={style.demoInfo}>
                      <div className={style.demoLabel}>{c.label}</div>
                      <div className={style.demoRoute}>{c.desc}</div>
                      <div className={style.demoExample}>"{c.example}"</div>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {messages.map((msg) => {
            const text = getMessageText(msg.parts as { type: string; text?: string }[])
            return msg.role === 'user' ? (
              <div key={msg.id} className={style.userRow}>
                <div className={style.userBubble}>{text}</div>
              </div>
            ) : (
              <div key={msg.id} className={style.aiRow}>
                <div className={style.aiAvatar}>🤖</div>
                <div className={style.aiContent}>
                  <ReactMarkdown>{text}</ReactMarkdown>
                  {isLoading && msg.id === messages.at(-1)?.id && (
                    <span className={style.cursor} />
                  )}
                </div>
              </div>
            )
          })}

          {isLoading && lastIsUser && (
            <div className={style.aiRow}>
              <div className={style.aiAvatar}>🤖</div>
              <div className={style.thinkingBubble}>
                <span className={style.thinkingDots}>
                  <span />
                  <span />
                  <span />
                </span>
                <span className={style.thinkingText}>分诊路由中...</span>
              </div>
            </div>
          )}

          {error && (
            <div className={style.errorRow}>
              <div className={style.aiAvatar}>🤖</div>
              <div className={style.errorContent}>⚠ {error.message}</div>
            </div>
          )}

          <div ref={bottomRef} />
        </div>

        <aside className={style.traceAside}>
          <div className={style.traceAsideTitle}>运行详情</div>
          <RunTracePanel
            trace={trace}
            liveSteps={liveSteps}
            liveUsage={liveUsage}
            sessionUsage={sessionUsage}
            loading={isLoading}
          />
        </aside>
      </div>

      <div className={style.inputWrap}>
        <form
          className={style.inputBar}
          onSubmit={(e) => {
            e.preventDefault()
            submit()
          }}
        >
          <TextArea
            className={style.textarea}
            autoSize={{ minRows: 1, maxRows: 6 }}
            placeholder="问我任何事，分诊助手会自动路由给合适的专家（Enter 发送）"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={onKeyDown}
          />
          <Button
            className={style.sendBtn}
            type="primary"
            shape="circle"
            htmlType="submit"
            loading={isLoading}
            disabled={!input.trim()}
          >
            {isLoading ? '' : '↑'}
          </Button>
        </form>
        <p className={style.disclaimer}>右侧展示各 Agent 的运行步骤与 Token 用量。</p>
      </div>
    </div>
  )
}

export default memo(MultiAgent)
