import { useChat } from '@ai-sdk/react'
import { Button, Input, Tag } from 'antd'
import { memo, useEffect, useMemo, useRef, useState } from 'react'
import ReactMarkdown from 'react-markdown'

import {
  emptyTokenUsage,
  getMessageText,
  mergeTokenUsage,
  type AgentRunTrace,
  type TokenUsageStats,
  type TraceStep,
} from '@/view/Agent/shared'
import { AgentDebugChatTransport } from '@/view/Agent/transport'
import { RunTracePanel } from '@/view/Agent/trace-panel'
import { API } from '@/shared/api'
import style from './index.module.less'

const { TextArea } = Input

const LANG_GRAPH_API_URL = API.langGraph

const DEMO_CASES = [
  {
    icon: '🧮',
    label: '数学计算',
    example: '帮我计算 (256 * 48 + 1024) / 16',
    desc: 'agent → tools(calculate) → agent → END',
  },
  {
    icon: '🕐',
    label: '查询时间',
    example: '现在北京时间是几点？',
    desc: 'agent → tools(get_time) → agent → END',
  },
  {
    icon: '🔄',
    label: '多步推理',
    example: '先告诉我现在几点，再计算 (当前小时数 + 8) * 3',
    desc: 'agent → tools → agent → tools → agent → END',
  },
  {
    icon: '💬',
    label: '直接回答',
    example: 'LangGraph 和 OpenAI Agents SDK 有什么区别？',
    desc: 'agent → END（无工具调用）',
  },
] as const

/** ReAct 图可视化节点列表 */
const GRAPH_NODES = [
  { id: 'START', label: 'START', color: '#13c2c2', emoji: '▶' },
  { id: 'agent', label: 'agent\n(LLM + tools)', color: '#1677ff', emoji: '🤖' },
  { id: 'tools', label: 'tools\n(execute)', color: '#52c41a', emoji: '🔧' },
  { id: 'END', label: 'END', color: '#8c8c8c', emoji: '⏹' },
]

const LangGraph = () => {
  const [trace, setTrace] = useState<AgentRunTrace | null>(null)
  const [liveSteps, setLiveSteps] = useState<TraceStep[]>([])
  const [liveUsage, setLiveUsage] = useState<TokenUsageStats | null>(null)
  const [sessionUsage, setSessionUsage] = useState<TokenUsageStats>(emptyTokenUsage())

  const transport = useMemo(
    () =>
      new AgentDebugChatTransport({
        api: LANG_GRAPH_API_URL,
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

  const toolCallCount = liveSteps.filter((s) => s.kind === 'tool_call').length
  const modelCallCount = liveSteps.filter((s) => s.kind === 'model_response').length

  return (
    <div className={style.page}>
      <div className={style.header}>
        <div className={style.headerLeft}>
          <span className={style.headerDot} />
          <span className={style.headerTitle}>LangGraph</span>
          <Tag color="cyan">StateGraph · ReAct</Tag>
          {isLoading && liveSteps.length > 0 && (
            <Tag color="processing">{liveSteps.length} 步</Tag>
          )}
          {toolCallCount > 0 && (
            <Tag color="green">工具 {toolCallCount} 次</Tag>
          )}
          {modelCallCount > 0 && (
            <Tag color="blue">LLM {modelCallCount} 次</Tag>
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
          <span className={style.headerSub}>@langchain/langgraph · gpt-4o-mini · ReAct Loop</span>
        </div>
      </div>

      <div className={style.body}>
        <div className={style.messages}>
          {!hasMessages && (
            <div className={style.welcome}>
              {/* StateGraph 可视化 */}
              <div className={style.graphDiagram}>
                <div className={style.graphTitle}>StateGraph 结构</div>
                <div className={style.graphFlow}>
                  <div className={`${style.graphNode} ${style.nodeStart}`}>
                    <span className={style.nodeEmoji}>▶</span>
                    <span className={style.nodeLabel}>START</span>
                  </div>
                  <div className={style.graphEdge}>↓</div>
                  <div className={`${style.graphNode} ${style.nodeAgent}`}>
                    <span className={style.nodeEmoji}>🤖</span>
                    <span className={style.nodeLabel}>agent</span>
                    <span className={style.nodeDesc}>ChatOpenAI + bindTools</span>
                  </div>
                  <div className={style.graphConditional}>
                    <div className={style.condLabel}>shouldContinue</div>
                    <div className={style.condBranches}>
                      <div className={style.condBranch}>
                        <div className={style.condLine} />
                        <div className={`${style.graphNode} ${style.nodeTools}`}>
                          <span className={style.nodeEmoji}>🔧</span>
                          <span className={style.nodeLabel}>tools</span>
                          <span className={style.nodeDesc}>ToolNode</span>
                        </div>
                        <div className={style.loopArrow}>↑ 回到 agent</div>
                      </div>
                      <div className={style.condBranch}>
                        <div className={style.condLine} />
                        <div className={`${style.graphNode} ${style.nodeEnd}`}>
                          <span className={style.nodeEmoji}>⏹</span>
                          <span className={style.nodeLabel}>END</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <p className={style.welcomeDesc}>
                使用 <code>@langchain/langgraph</code> 构建的 <b>ReAct Agent</b>。
                通过 <code>StateGraph</code> 定义节点与边，LLM 在 <b>agent</b> 节点决策，
                工具在 <b>tools</b> 节点执行，形成循环直到任务完成。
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
                <span className={style.thinkingText}>
                  {toolCallCount > 0
                    ? `图循环中… 已执行 ${toolCallCount} 次工具`
                    : 'LangGraph 运行中…'}
                </span>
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
            placeholder="问我任何事，LangGraph ReAct Agent 会自动循环调用工具（Enter 发送）"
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
        <p className={style.disclaimer}>
          右侧展示 LangGraph 图节点执行步骤、Token 用量与 streamEvents 数据。
        </p>
      </div>
    </div>
  )
}

export default memo(LangGraph)
