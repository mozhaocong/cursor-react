import { useChat } from '@ai-sdk/react'
import { Button, Input } from 'antd'
import { TextStreamChatTransport } from 'ai'
import { memo, useEffect, useRef, useState } from 'react'
import ReactMarkdown from 'react-markdown'

import style from './index.module.less'

const { TextArea } = Input

const transport = new TextStreamChatTransport({
  api: 'http://localhost:3015/openAi/chat',
})

const getMessageText = (parts: { type: string; text?: string }[]) =>
  parts
    .filter((p): p is { type: 'text'; text: string } => p.type === 'text')
    .map((p) => p.text)
    .join('')

const OpenAi = () => {
  const { messages, sendMessage, status, error } = useChat({ transport })

  const [input, setInput] = useState('')
  const bottomRef = useRef<HTMLDivElement>(null)
  const isLoading = status === 'submitted' || status === 'streaming'

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  const submit = () => {
    const text = input.trim()
    if (!text || isLoading) return
    sendMessage({ text })
    setInput('')
  }

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    submit()
  }

  const onKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      submit()
    }
  }

  const lastIsUser = messages.at(-1)?.role === 'user'

  return (
    <div className={style.page}>
      {/* 顶部导航栏 */}
      <div className={style.header}>
        <span className={style.headerTitle}>新的对话</span>
        <span className={style.headerModel}>GPT-4o mini</span>
      </div>

      {/* 消息列表 */}
      <div className={style.messages}>
        {messages.length === 0 && (
          <div className={style.empty}>
            <div className={style.emptyLogo}>
              <span>✦</span>
            </div>
            <h2 className={style.emptyTitle}>今天有什么我可以帮你的？</h2>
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
              <div className={style.aiAvatar}>AI</div>
              <div className={style.aiContent}>
                <ReactMarkdown>{text}</ReactMarkdown>
                {isLoading && msg.id === messages.at(-1)?.id && (
                  <span className={style.cursor} />
                )}
              </div>
            </div>
          )
        })}

        {/* 等待 AI 首字符时的占位 */}
        {isLoading && lastIsUser && (
          <div className={style.aiRow}>
            <div className={style.aiAvatar}>AI</div>
            <div className={style.aiContent}>
              <span className={style.dot}>●</span>
            </div>
          </div>
        )}

        {error && (
          <div className={style.errorRow}>
            <div className={style.aiAvatar}>AI</div>
            <div className={style.errorContent}>⚠ {error.message}</div>
          </div>
        )}

        <div ref={bottomRef} />
      </div>

      {/* 底部输入区 */}
      <div className={style.inputWrap}>
        <form className={style.inputBar} onSubmit={onSubmit}>
          <TextArea
            className={style.textarea}
            autoSize={{ minRows: 1, maxRows: 6 }}
            placeholder="给 AI 发送消息（Enter 发送，Shift+Enter 换行）"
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
        <p className={style.disclaimer}>AI 可能会出错，请核查重要信息。</p>
      </div>
    </div>
  )
}

export default memo(OpenAi)
