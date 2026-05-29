import { Button, Input, InputNumber, Select, Slider, Tag, Tooltip } from 'antd'
import { memo, useCallback, useEffect, useRef, useState } from 'react'
import ReactMarkdown from 'react-markdown'

import { RunTracePanel } from '@/view/Agent/trace-panel'
import {
  emptyTokenUsage,
  mergeTokenUsage,
  type AgentRunTrace,
  type TokenUsageStats,
  type TraceStep,
} from '@/view/Agent/shared'
import { type RetrievedDoc, type RagMessage, streamRagGraph } from './transport/RagTransport'
import style from './index.module.less'

const { TextArea } = Input
const RAG_API = 'http://localhost:3015/openAi/rag-graph'

const RagGraph = () => {
  /* ── 集合 & 参数 ── */
  const [collections, setCollections] = useState<string[]>([])
  const [collectionName, setCollectionName] = useState('')
  const [limit, setLimit] = useState(5)
  const [scoreThreshold, setScoreThreshold] = useState(0.3)

  /* ── 消息 ── */
  const [messages, setMessages] = useState<RagMessage[]>([])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [streamingText, setStreamingText] = useState('')
  const [currentDocs, setCurrentDocs] = useState<RetrievedDoc[]>([])

  /* ── Trace ── */
  const [trace, setTrace] = useState<AgentRunTrace | null>(null)
  const [liveSteps, setLiveSteps] = useState<TraceStep[]>([])
  const [liveUsage, setLiveUsage] = useState<TokenUsageStats | null>(null)
  const [sessionUsage, setSessionUsage] = useState<TokenUsageStats>(emptyTokenUsage())

  const bottomRef = useRef<HTMLDivElement>(null)
  const abortRef = useRef<AbortController | null>(null)

  /* ── 获取集合列表 ── */
  const fetchCollections = useCallback(async () => {
    try {
      const res = await fetch('http://localhost:3015/qdrant/collections')
      if (!res.ok) return
      const data: Array<{ name: string }> = await res.json()
      setCollections(data.map((d) => d.name))
    } catch { /* ignore */ }
  }, [])

  useEffect(() => { fetchCollections() }, [fetchCollections])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, streamingText])

  /* ── 发送消息 ── */
  const submit = async () => {
    const text = input.trim()
    if (!text || loading) return
    if (!collectionName) return

    abortRef.current?.abort()
    abortRef.current = new AbortController()

    const userMsg: RagMessage = { id: `u-${Date.now()}`, role: 'user', text }
    setMessages((prev) => [...prev, userMsg])
    setInput('')
    setLoading(true)
    setStreamingText('')
    setCurrentDocs([])
    setLiveSteps([])
    setLiveUsage(null)
    setTrace(null)

    let accumulated = ''
    let msgDocs: RetrievedDoc[] = []

    const history = [...messages, userMsg].map((m) => ({
      role: m.role,
      parts: [{ type: 'text', text: m.text }],
    }))

    await streamRagGraph(
      RAG_API,
      { messages: history, collectionName, limit, scoreThreshold },
      {
        onText: (delta) => {
          accumulated += delta
          setStreamingText(accumulated)
        },
        onRetrieve: (docs) => {
          msgDocs = docs
          setCurrentDocs(docs)
        },
        onTraceStep: (step) => {
          setLiveSteps((prev) => [...prev, step])
        },
        onTraceUsage: (u) => setLiveUsage(u),
        onTrace: (t) => {
          setTrace(t)
          setLiveUsage(t.usage)
          setSessionUsage((prev) => mergeTokenUsage(prev, t.usage))
        },
        onDone: () => {
          setMessages((prev) => [
            ...prev,
            {
              id: `a-${Date.now()}`,
              role: 'assistant',
              text: accumulated,
              docs: msgDocs,
            },
          ])
          setStreamingText('')
          setLoading(false)
        },
        onError: (msg) => {
          setMessages((prev) => [
            ...prev,
            { id: `e-${Date.now()}`, role: 'assistant', text: `⚠ ${msg}` },
          ])
          setStreamingText('')
          setLoading(false)
        },
      },
      abortRef.current.signal,
    )
  }

  const onKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      submit()
    }
  }

  const getScoreColor = (score: number) => {
    if (score >= 0.85) return '#10a37f'
    if (score >= 0.65) return '#52c41a'
    if (score >= 0.45) return '#faad14'
    return '#ff7a45'
  }

  const hasMessages = messages.length > 0

  return (
    <div className={style.page}>
      {/* ── 顶部标题栏 ── */}
      <div className={style.header}>
        <div className={style.headerLeft}>
          <span className={style.headerDot} />
          <span className={style.headerTitle}>RAG Graph</span>
          <Tag color="blue">text-embedding-3-small</Tag>
          <Tag color="purple">Qdrant</Tag>
          <Tag color="cyan">LangGraph</Tag>
          {loading && liveSteps.length > 0 && (
            <Tag color="processing">{liveSteps.length} 步</Tag>
          )}
          {(liveUsage?.totalTokens ?? 0) > 0 && (
            <Tag color="geekblue">
              本轮 {liveUsage?.totalTokens.toLocaleString('zh-CN')} tok
            </Tag>
          )}
          {sessionUsage.totalTokens > 0 && (
            <Tag color="default">
              累计 {sessionUsage.totalTokens.toLocaleString('zh-CN')} tok
            </Tag>
          )}
        </div>
        <div className={style.headerRight}>
          {/* 集合选择 */}
          <Select
            className={style.colSelect}
            placeholder="选择知识库集合"
            value={collectionName || undefined}
            onChange={setCollectionName}
            options={collections.map((c) => ({ value: c, label: c }))}
            allowClear
            onClear={() => setCollectionName('')}
          />
          {/* 参数 */}
          <div className={style.paramGroup}>
            <span className={style.paramLabel}>Top-K</span>
            <InputNumber
              min={1} max={20} value={limit}
              onChange={(v) => setLimit(v ?? 5)}
              size="small" style={{ width: 56 }}
            />
          </div>
          <div className={style.paramGroup}>
            <span className={style.paramLabel}>
              阈值 {(scoreThreshold * 100).toFixed(0)}%
            </span>
            <Slider
              min={0} max={1} step={0.05}
              value={scoreThreshold}
              onChange={setScoreThreshold}
              style={{ width: 80 }}
            />
          </div>
        </div>
      </div>

      {/* ── 主体 ── */}
      <div className={style.body}>
        {/* 消息区 */}
        <div className={style.chatArea}>
          {!hasMessages && !loading && (
            <div className={style.welcome}>
              <div className={style.welcomeIcon}>🧠</div>
              <h2 className={style.welcomeTitle}>RAG 知识库问答</h2>
              <p className={style.welcomeDesc}>
                基于 <strong>text-embedding-3-small</strong> 嵌入 + <strong>Qdrant</strong> 检索 +{' '}
                <strong>LangGraph</strong> 编排，从知识库中检索相关内容后生成回答
              </p>
              {!collectionName && (
                <div className={style.welcomeTip}>
                  ↑ 请先在顶部选择知识库集合
                </div>
              )}
              {collectionName && (
                <div className={style.welcomeExamples}>
                  <p className={style.examplesLabel}>试试这些问题：</p>
                  {['什么是 RAG？', '向量数据库有哪些？', '推荐一个前端框架'].map((q) => (
                    <button
                      key={q}
                      className={style.exampleBtn}
                      onClick={() => {
                        setInput(q)
                      }}
                    >
                      {q}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {messages.map((msg) =>
            msg.role === 'user' ? (
              <div key={msg.id} className={style.userRow}>
                <div className={style.userBubble}>{msg.text}</div>
              </div>
            ) : (
              <div key={msg.id} className={style.aiRow}>
                <div className={style.aiAvatar}>🧠</div>
                <div className={style.aiContent}>
                  <ReactMarkdown>{msg.text}</ReactMarkdown>
                  {/* 来源卡片 */}
                  {msg.docs && msg.docs.length > 0 && (
                    <div className={style.sourcesWrap}>
                      <div className={style.sourcesLabel}>📎 检索来源（{msg.docs.length} 条）</div>
                      <div className={style.sourcesList}>
                        {msg.docs.map((doc, i) => (
                          <Tooltip
                            key={i}
                            title={
                              <div>
                                <p style={{ marginBottom: 4, fontWeight: 600 }}>
                                  相似度：{(doc.score * 100).toFixed(1)}%
                                </p>
                                <p style={{ margin: 0 }}>{doc.text}</p>
                              </div>
                            }
                            placement="top"
                          >
                            <div className={style.sourceCard}>
                              <span
                                className={style.sourceScore}
                                style={{ color: getScoreColor(doc.score) }}
                              >
                                {(doc.score * 100).toFixed(0)}%
                              </span>
                              <span className={style.sourceText}>{doc.text.slice(0, 40)}…</span>
                            </div>
                          </Tooltip>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            ),
          )}

          {/* 流式回答中 */}
          {loading && (
            <div className={style.aiRow}>
              <div className={style.aiAvatar}>🧠</div>
              <div className={style.aiContent}>
                {streamingText ? (
                  <>
                    <ReactMarkdown>{streamingText}</ReactMarkdown>
                    <span className={style.cursor} />
                  </>
                ) : (
                  <div className={style.thinkingBubble}>
                    <span className={style.thinkingDots}>
                      <span /><span /><span />
                    </span>
                    <span className={style.thinkingText}>
                      {liveSteps.at(-1)?.name === 'qdrant_retrieve'
                        ? '检索知识库中…'
                        : liveSteps.at(-1)?.name === 'llm_generate'
                          ? '生成回答中…'
                          : '处理中…'}
                    </span>
                  </div>
                )}
                {/* 实时来源预览 */}
                {currentDocs.length > 0 && !streamingText && (
                  <div className={style.sourcesWrap}>
                    <div className={style.sourcesLabel}>
                      📎 找到 {currentDocs.length} 条相关内容，生成中…
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          <div ref={bottomRef} />
        </div>

        {/* Trace 面板 */}
        <aside className={style.traceAside}>
          <div className={style.traceAsideTitle}>运行详情</div>
          <RunTracePanel
            trace={trace}
            liveSteps={liveSteps}
            liveUsage={liveUsage}
            sessionUsage={sessionUsage}
            loading={loading}
          />
        </aside>
      </div>

      {/* ── 输入区 ── */}
      <div className={style.inputWrap}>
        {!collectionName && (
          <div className={style.noCollectionTip}>请先在顶部选择知识库集合</div>
        )}
        <form
          className={style.inputBar}
          onSubmit={(e) => { e.preventDefault(); submit() }}
        >
          <TextArea
            className={style.textarea}
            autoSize={{ minRows: 1, maxRows: 5 }}
            placeholder={
              collectionName
                ? `向「${collectionName}」知识库提问（Enter 发送）`
                : '请先选择知识库集合…'
            }
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={onKeyDown}
            disabled={!collectionName}
          />
          <Button
            className={style.sendBtn}
            type="primary"
            shape="circle"
            htmlType="submit"
            loading={loading}
            disabled={!input.trim() || !collectionName}
          >
            {loading ? '' : '↑'}
          </Button>
        </form>
        <p className={style.disclaimer}>
          流程：parse_query → qdrant_retrieve（embedding + 向量搜索）→ llm_generate
        </p>
      </div>
    </div>
  )
}

export default memo(RagGraph)
