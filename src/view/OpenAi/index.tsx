import { useChat } from '@ai-sdk/react'
import { Button, Input, message } from 'antd'
import { memo, useEffect, useMemo, useRef, useState } from 'react'
import ReactMarkdown from 'react-markdown'

import type { FileResultPayload, ImageResultPayload } from '@/shared/agentStream'
import { AgentDebugChatTransport } from '@/shared/transport'
import { getMessageText } from '@/shared/utils'
import { API } from '@/shared/api'
import style from './index.module.less'

// ── 文件下载 ──────────────────────────────────────────────────────────────────

function base64ToBlob(base64: string, mimeType: string): Blob {
  const binary = atob(base64)
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i)
  return new Blob([bytes], { type: mimeType })
}

function downloadFile(file: FileResultPayload) {
  const blob =
    file.encoding === 'base64'
      ? base64ToBlob(file.content, file.mimeType)
      : new Blob([file.content], { type: file.mimeType })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = file.filename
  a.click()
  URL.revokeObjectURL(url)
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

function fileIcon(filename: string, isArchive?: boolean): string {
  if (isArchive || filename.endsWith('.zip')) return '📦'
  const ext = filename.split('.').pop()?.toLowerCase() ?? ''
  const map: Record<string, string> = {
    md: '📝', txt: '📄', csv: '📊', json: '🔧', html: '🌐',
    ts: '🟦', tsx: '🟦', js: '🟨', jsx: '🟨', py: '🐍',
    java: '☕', go: '🐹', rs: '🦀', sh: '🖥️', css: '🎨',
    yaml: '⚙️', yml: '⚙️', sql: '🗄️',
  }
  return map[ext] ?? '📄'
}

function fileMetaText(file: FileResultPayload): string {
  if (file.fileCount != null && file.fileCount > 0) {
    return `包含 ${file.fileCount} 个文件 · ${formatBytes(file.size)}`
  }
  return formatBytes(file.size)
}

const { TextArea } = Input

// ── 附件类型 ──────────────────────────────────────────────────────────────────

interface Attachment {
  type: 'image' | 'file'
  /** 图片：base64 data URL；文本文件：原始文本 */
  data: string
  name: string
  mimeType: string
}

const ACCEPT = [
  'image/jpeg', 'image/png', 'image/gif', 'image/webp',
  '.txt', '.md', '.csv', '.json', '.ts', '.tsx', '.js', '.jsx',
  '.py', '.java', '.go', '.rs', '.c', '.cpp', '.h',
  '.css', '.html', '.xml', '.yaml', '.yml', '.sh',
].join(',')

const MAX_IMAGE_SIZE = 4 * 1024 * 1024  // 4 MB
const MAX_TEXT_SIZE  = 100 * 1024        // 100 KB

function readFileAsAttachment(file: File): Promise<Attachment> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    if (file.type.startsWith('image/')) {
      reader.readAsDataURL(file)
      reader.onload = () => resolve({ type: 'image', data: reader.result as string, name: file.name, mimeType: file.type })
    } else {
      reader.readAsText(file, 'utf-8')
      reader.onload = () => resolve({ type: 'file', data: reader.result as string, name: file.name, mimeType: file.type })
    }
    reader.onerror = () => reject(new Error(`读取 ${file.name} 失败`))
  })
}

// ── 组件 ──────────────────────────────────────────────────────────────────────

const OpenAi = () => {
  // transport 用 useMemo 创建一次；回调通过 messagesRef 访问最新状态
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const transport = useMemo(
    () =>
      new AgentDebugChatTransport({
        api: API.chat,
        onImageResult: (data) => {
          const lastAi = messagesRef.current.filter((m) => m.role === 'assistant').at(-1)
          if (lastAi) {
            setAiImgMap((prev) => {
              const next = new Map(prev)
              next.set(lastAi.id, [...(prev.get(lastAi.id) ?? []), data])
              return next
            })
          } else {
            pendingAiImagesRef.current.push(data)
          }
        },
        onFileResult: (data) => {
          const lastAi = messagesRef.current.filter((m) => m.role === 'assistant').at(-1)
          if (lastAi) {
            setAiFileMap((prev) => {
              const next = new Map(prev)
              next.set(lastAi.id, [...(prev.get(lastAi.id) ?? []), data])
              return next
            })
          } else {
            pendingAiFilesRef.current.push(data)
          }
        },
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  )

  const { messages, sendMessage, status, error } = useChat({ transport })

  const [input, setInput] = useState('')
  const [pending, setPending] = useState<Attachment[]>([])
  // 按用户消息顺序存储附件（sentAttachments[0] 对应第 1 条用户消息，以此类推）
  const [sentAttachments, setSentAttachments] = useState<Attachment[][]>([])
  // AI 消息 id → 该轮生成的图片列表
  const [aiImgMap, setAiImgMap] = useState<Map<string, ImageResultPayload[]>>(new Map())
  const pendingAiImagesRef = useRef<ImageResultPayload[]>([])
  // AI 消息 id → 该轮导出的文件列表
  const [aiFileMap, setAiFileMap] = useState<Map<string, FileResultPayload[]>>(new Map())
  const pendingAiFilesRef = useRef<FileResultPayload[]>([])
  // 用于在 useMemo transport 的回调里访问最新 messages（避免闭包过期）
  const messagesRef = useRef(messages)
  messagesRef.current = messages

  const fileInputRef = useRef<HTMLInputElement>(null)
  const bottomRef = useRef<HTMLDivElement>(null)
  const isLoading = status === 'submitted' || status === 'streaming'
  const [msgApi, contextHolder] = message.useMessage()

  // 用户消息 id 按序列表，用于通过索引查找对应附件
  const userMsgIds = useMemo(
    () => messages.filter((m) => m.role === 'user').map((m) => m.id),
    [messages]
  )

  // 自动滚动到底部
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  // 当 AI 消息首次出现时，把 pendingAiImages / pendingAiFiles 关联上去
  useEffect(() => {
    const lastAi = messages.filter((m) => m.role === 'assistant').at(-1)
    if (!lastAi) return

    if (pendingAiImagesRef.current.length > 0) {
      setAiImgMap((prev) => {
        const next = new Map(prev)
        next.set(lastAi.id, [...(prev.get(lastAi.id) ?? []), ...pendingAiImagesRef.current])
        return next
      })
      pendingAiImagesRef.current = []
    }

    if (pendingAiFilesRef.current.length > 0) {
      setAiFileMap((prev) => {
        const next = new Map(prev)
        next.set(lastAi.id, [...(prev.get(lastAi.id) ?? []), ...pendingAiFilesRef.current])
        return next
      })
      pendingAiFilesRef.current = []
    }
  }, [messages])

  // ── 文件选择 ────────────────────────────────────────────────────────────────

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? [])
    e.target.value = ''

    for (const file of files) {
      if (file.type.startsWith('image/') && file.size > MAX_IMAGE_SIZE) {
        msgApi.warning(`${file.name} 超过 4 MB，已跳过`)
        continue
      }
      if (!file.type.startsWith('image/') && file.size > MAX_TEXT_SIZE) {
        msgApi.warning(`${file.name} 超过 100 KB，已跳过`)
        continue
      }
      try {
        const att = await readFileAsAttachment(file)
        setPending((prev) => [...prev, att])
      } catch {
        msgApi.error(`读取 ${file.name} 失败`)
      }
    }
  }

  const removeAttachment = (idx: number) => {
    setPending((prev) => prev.filter((_, i) => i !== idx))
  }

  // ── 发送 ────────────────────────────────────────────────────────────────────

  const submit = () => {
    const text = input.trim()
    if (!text && pending.length === 0) return
    if (isLoading) return

    // 在 sendMessage 之前先追加（与 messages 在同一 React 批次里更新，索引对齐）
    setSentAttachments((prev) => [...prev, [...pending]])

    sendMessage(
      { text: text || '（附件）' },
      {
        body: {
          attachments: pending.map((a) => ({
            type: a.type,
            data: a.data,
            name: a.name,
            mimeType: a.mimeType,
          })),
        },
      }
    )
    setPending([])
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

  // ── 渲染 ────────────────────────────────────────────────────────────────────

  return (
    <div className={style.page}>
      {contextHolder}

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
          // 通过该 id 在用户消息列表中的位置，查找对应的附件组
          const userIdx = userMsgIds.indexOf(msg.id)
          const atts = sentAttachments[userIdx] ?? []

          return msg.role === 'user' ? (
            <div key={msg.id} className={style.userRow}>
              <div className={style.userBubble}>
                {/* 图片附件 */}
                {atts.filter((a) => a.type === 'image').map((a, i) => (
                  <img key={i} className={style.msgImage} src={a.data} alt={a.name} />
                ))}
                {/* 文本文件附件 */}
                {atts.filter((a) => a.type === 'file').map((a, i) => (
                  <div key={i} className={style.fileChip}>📄 {a.name}</div>
                ))}
                {/* 正文（如果不是纯占位符） */}
                {text && text !== '（附件）' && <div>{text}</div>}
              </div>
            </div>
          ) : (
            <div key={msg.id} className={style.aiRow}>
              <div className={style.aiAvatar}>AI</div>
              <div className={style.aiContent}>
                <ReactMarkdown>{text}</ReactMarkdown>
                {/* 该轮 AI 回复中生成的图片 */}
                {(aiImgMap.get(msg.id) ?? []).map((img, i) => (
                  <div key={i} className={style.aiImageWrap}>
                    <img
                      className={style.aiImage}
                      src={img.url ? img.url : `data:image/png;base64,${img.b64}`}
                      alt={img.revisedPrompt ?? '生成的图片'}
                    />
                    {img.revisedPrompt && (
                      <div className={style.aiImageCaption}>{img.revisedPrompt}</div>
                    )}
                  </div>
                ))}
                {/* 该轮 AI 回复中导出的文件 */}
                {(aiFileMap.get(msg.id) ?? []).map((file, i) => (
                  <div key={i} className={style.fileCard}>
                    <div className={style.fileCardIcon}>{fileIcon(file.filename, file.encoding === 'base64')}</div>
                    <div className={style.fileCardInfo}>
                      <div className={style.fileCardName}>{file.filename}</div>
                      <div className={style.fileCardMeta}>{fileMetaText(file)}</div>
                      {file.entries && file.entries.length > 0 && (
                        <div className={style.fileCardEntries}>
                          {file.entries.slice(0, 6).map((entry) => (
                            <span key={entry} className={style.fileCardEntry}>{entry}</span>
                          ))}
                          {file.entries.length > 6 && (
                            <span className={style.fileCardEntryMore}>…还有 {file.entries.length - 6} 个</span>
                          )}
                        </div>
                      )}
                    </div>
                    <button
                      type="button"
                      className={style.fileCardBtn}
                      onClick={() => downloadFile(file)}
                    >
                      ↓ 下载
                    </button>
                  </div>
                ))}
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

        {/* 待发附件预览区 */}
        {pending.length > 0 && (
          <div className={style.attachPreview}>
            {pending.map((a, idx) => (
              <div key={idx} className={style.attachItem}>
                {a.type === 'image' ? (
                  <img className={style.attachThumb} src={a.data} alt={a.name} />
                ) : (
                  <div className={style.attachFileChip}>📄 {a.name}</div>
                )}
                <button
                  type="button"
                  className={style.attachRemove}
                  onClick={() => removeAttachment(idx)}
                >
                  ×
                </button>
              </div>
            ))}
          </div>
        )}

        <form className={style.inputBar} onSubmit={onSubmit}>
          {/* 隐藏的文件 input */}
          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept={ACCEPT}
            style={{ display: 'none' }}
            onChange={handleFileChange}
          />

          {/* 回形针按钮 */}
          <button
            type="button"
            className={style.attachBtn}
            title="添加图片或文件"
            onClick={() => fileInputRef.current?.click()}
          >
            📎
          </button>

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
            disabled={!input.trim() && pending.length === 0}
          >
            {isLoading ? '' : '↑'}
          </Button>
        </form>
        <p className={style.disclaimer}>支持上传图片（JPG/PNG/GIF/WebP）和文本文件，AI 可能会出错，请核查重要信息。</p>
      </div>
    </div>
  )
}

export default memo(OpenAi)
