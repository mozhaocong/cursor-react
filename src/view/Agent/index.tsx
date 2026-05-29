import { useChat } from '@ai-sdk/react'
import { Button, Input, Tag } from 'antd'
import { memo, useEffect, useMemo, useRef, useState } from 'react'
import ReactMarkdown from 'react-markdown'

import { FlowChartModal } from './flow-chart'
import {
  AGENT_API_URL,
  AGENT_META_URL,
  AGENT_TOOLS,
  emptyTokenUsage,
  getMessageText,
  mergeTokenUsage,
  type AgentRunTrace,
  type TokenUsageStats,
  type TraceStep,
  type WeatherCardPayload,
} from './shared'
import { AgentDebugChatTransport } from './transport'
import { RunTracePanel } from './trace-panel'
import { WeatherCard } from './weather-card'
import style from './index.module.less'

const { TextArea } = Input

const Agent = () => {
  const [trace, setTrace] = useState<AgentRunTrace | null>(null)
  const [liveSteps, setLiveSteps] = useState<TraceStep[]>([])
  const [liveUsage, setLiveUsage] = useState<TokenUsageStats | null>(null)
  const [sessionUsage, setSessionUsage] = useState<TokenUsageStats>(emptyTokenUsage())
  const [weatherByMessageId, setWeatherByMessageId] = useState<
    Record<string, WeatherCardPayload>
  >({})
  const [turnWeather, setTurnWeather] = useState<WeatherCardPayload | null>(null)
  const [modelLabel, setModelLabel] = useState<string>('…')

  useEffect(() => {
    fetch(AGENT_META_URL)
      .then((r) => r.json())
      .then((meta: { displayName?: string; chatModelId?: string }) => {
        const name = meta.displayName ?? meta.chatModelId
        if (name) setModelLabel(name)
      })
      .catch(() => setModelLabel('未知模型'))
  }, [])

  const transport = useMemo(
    () =>
      new AgentDebugChatTransport({
        api: AGENT_API_URL,
        onTrace: (t) => {
          setTrace(t)
          setLiveSteps(t.steps)
          setLiveUsage(t.usage)
          setSessionUsage((prev) => mergeTokenUsage(prev, t.usage))
        },
        onTraceStep: (step) => {
          setLiveSteps((prev) => [...prev, step])
        },
        onTraceUsage: (usage) => {
          setLiveUsage(usage)
        },
        onWeatherCard: (data) => {
          setTurnWeather(data)
        },
      }),
    []
  )

  const { messages, sendMessage, status, error } = useChat({ transport })

  const [input, setInput] = useState('')
  const bottomRef = useRef<HTMLDivElement>(null)
  const isLoading = status === 'submitted' || status === 'streaming'

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, turnWeather])

  useEffect(() => {
    if (!turnWeather) return
    const last = messages.at(-1)
    if (last?.role === 'assistant') {
      setWeatherByMessageId((prev) => ({ ...prev, [last.id]: turnWeather }))
    }
  }, [messages, turnWeather])

  const submit = (text?: string) => {
    const msg = (text ?? input).trim()
    if (!msg || isLoading) return
    setLiveSteps([])
    setLiveUsage(null)
    setTrace(null)
    setTurnWeather(null)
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
  const lastAssistantId = useMemo(() => {
    for (let i = messages.length - 1; i >= 0; i--) {
      if (messages[i].role === 'assistant') return messages[i].id
    }
    return null
  }, [messages])

  return (
    <div className={style.page}>
      <div className={style.header}>
        <div className={style.headerLeft}>
          <span className={style.headerDot} />
          <span className={style.headerTitle}>AI Agent</span>
          <Tag color="green" className={style.headerTag}>
            在线
          </Tag>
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
          <FlowChartModal trace={trace} steps={liveSteps} loading={isLoading} size="small" />
          <span className={style.headerSub}>
            {modelLabel} · Token 统计 · 运行观测
          </span>
        </div>
      </div>

      <div className={style.body}>
        <div className={style.messages}>
          {!hasMessages && (
            <div className={style.welcome}>
              <div className={style.welcomeIcon}>🤖</div>
              <h2 className={style.welcomeTitle}>我是 AI Agent</h2>
              <p className={style.welcomeDesc}>
                我可以主动调用工具来帮你完成任务。右侧可查看 LLM 输入、输出、Token 与原始请求数据。
              </p>
              <div className={style.toolGrid}>
                {AGENT_TOOLS.map((t) => (
                  <button
                    key={t.name}
                    className={style.toolCard}
                    onClick={() => submit(t.example)}
                  >
                    <span className={style.toolIcon}>{t.icon}</span>
                    <div>
                      <div className={style.toolName}>{t.name}</div>
                      <div className={style.toolDesc}>{t.desc}</div>
                    </div>
                  </button>
                ))}
              </div>
              <div className={style.examples}>
                <p className={style.examplesLabel}>点击试试 →</p>
                <div className={style.exampleBtns}>
                  {AGENT_TOOLS.map((t) => (
                    <button
                      key={t.example}
                      className={style.exampleBtn}
                      onClick={() => submit(t.example)}
                    >
                      {t.example}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {messages.map((msg) => {
            const text = getMessageText(msg.parts as { type: string; text?: string }[])
            const weather =
              weatherByMessageId[msg.id] ??
              (msg.id === lastAssistantId ? turnWeather : null)
            return msg.role === 'user' ? (
              <div key={msg.id} className={style.userRow}>
                <div className={style.userBubble}>{text}</div>
              </div>
            ) : (
              <div key={msg.id} className={style.aiRow}>
                <div className={style.aiAvatar}>🤖</div>
                <div className={style.aiContent}>
                  {weather && <WeatherCard data={weather} />}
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
              <div className={style.aiContent}>
                {turnWeather && <WeatherCard data={turnWeather} />}
                <div className={style.thinkingBubble}>
                  <span className={style.thinkingDots}>
                    <span />
                    <span />
                    <span />
                  </span>
                  <span className={style.thinkingText}>正在调用工具思考中...</span>
                </div>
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
          <div className={style.traceAsideTitle}>
            <span>运行详情</span>
            <FlowChartModal trace={trace} steps={liveSteps} loading={isLoading} size="small" />
          </div>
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
            placeholder="问我任何事，需要时我会自动调用工具（Enter 发送）"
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
        <p className={style.disclaimer}>右侧展示输入、输出、Token 用量与 OpenAI 原始 payload。</p>
      </div>
    </div>
  )
}

export default memo(Agent)
