import { useChat } from '@ai-sdk/react'
import { Button, Input, Tag } from 'antd'
import { TextStreamChatTransport } from 'ai'
import { memo, useEffect, useRef, useState } from 'react'
import ReactMarkdown from 'react-markdown'

import style from './index.module.less'

const { TextArea } = Input

const transport = new TextStreamChatTransport({
  api: 'http://localhost:3015/openAi/agent',
})

const TOOLS = [
  { icon: '🕐', name: '查询时间', desc: '获取当前日期和时间', example: '现在是几点？' },
  { icon: '🧮', name: '数学计算', desc: '计算复杂数学表达式', example: '帮我计算 (128 * 37 + 456) / 12' },
  { icon: '🌤️', name: '天气查询', desc: '联网搜索实时天气', example: '广州今天天气怎么样？' },
]

const getMessageText = (parts: { type: string; text?: string }[]) =>
  parts
    .filter((p): p is { type: 'text'; text: string } => p.type === 'text')
    .map((p) => p.text)
    .join('')

const Agent = () => {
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
      {/* 顶部导航 */}
      <div className={style.header}>
        <div className={style.headerLeft}>
          <span className={style.headerDot} />
          <span className={style.headerTitle}>AI Agent</span>
          <Tag color="green" className={style.headerTag}>在线</Tag>
        </div>
        <span className={style.headerSub}>GPT-5.5 · 多步推理 · 工具调用</span>
      </div>

      {/* 消息区域 */}
      <div className={style.messages}>
        {/* 欢迎屏 */}
        {!hasMessages && (
          <div className={style.welcome}>
            <div className={style.welcomeIcon}>🤖</div>
            <h2 className={style.welcomeTitle}>我是 AI Agent</h2>
            <p className={style.welcomeDesc}>我可以主动调用工具来帮你完成任务，而不仅仅是回答问题。</p>

            {/* 工具卡片 */}
            <div className={style.toolGrid}>
              {TOOLS.map((t) => (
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

            {/* 示例问题 */}
            <div className={style.examples}>
              <p className={style.examplesLabel}>点击试试 →</p>
              <div className={style.exampleBtns}>
                {TOOLS.map((t) => (
                  <button
                    key={t.example}
                    className={style.exampleBtn}
                    onClick={() => submit(t.example)}
                  >
                    {t.example}
                  </button>
                ))}
                <button
                  className={style.exampleBtn}
                  onClick={() => submit('现在几点？帮我计算 (99 * 88) / 7，顺便告诉我上海的天气')}
                >
                  三件事一起做 🚀
                </button>
              </div>
            </div>
          </div>
        )}

        {/* 对话消息 */}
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

        {/* 工具调用等待 */}
        {isLoading && lastIsUser && (
          <div className={style.aiRow}>
            <div className={style.aiAvatar}>🤖</div>
            <div className={style.thinkingBubble}>
              <span className={style.thinkingDots}>
                <span />
                <span />
                <span />
              </span>
              <span className={style.thinkingText}>正在调用工具思考中...</span>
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

      {/* 底部输入 */}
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
        <p className={style.disclaimer}>Agent 最多自动执行 5 步工具调用后给出答案。</p>
      </div>
    </div>
  )
}

export default memo(Agent)
