import { useChat } from '@ai-sdk/react'
import { Button, Input, Radio, Tag, message } from 'antd'
import { memo, useMemo, useState } from 'react'

import {
  emptyTokenUsage,
  mergeTokenUsage,
  type AgentRunTrace,
  type ImageResultPayload,
  type TokenUsageStats,
  type TraceStep,
} from '@/view/Agent/shared'
import { AgentDebugChatTransport } from '@/view/Agent/transport'
import { RunTracePanel } from '@/view/Agent/trace-panel'
import { API } from '@/shared/api'
import style from './index.module.less'

const { TextArea } = Input

const IMAGE_GRAPH_API_URL = API.imageGraph

type ImageSize = '1024x1024' | '1024x1536' | '1536x1024'
type ImageQuality = 'low' | 'medium' | 'high'

const SIZE_OPTIONS: { value: ImageSize; label: string; desc: string }[] = [
  { value: '1024x1024', label: '1:1 方形', desc: '1024×1024' },
  { value: '1536x1024', label: '3:2 横版', desc: '1536×1024' },
  { value: '1024x1536', label: '2:3 竖版', desc: '1024×1536' },
]

const QUALITY_OPTIONS: { value: ImageQuality; label: string }[] = [
  { value: 'low', label: '低' },
  { value: 'medium', label: '中' },
  { value: 'high', label: '高' },
]

const DEMO_CASES = [
  {
    icon: '🌅',
    label: '风景摄影',
    example: '日落时分的海边，橙红色天空倒映在平静的海面上，远处有几艘渔船的剪影',
  },
  {
    icon: '🤖',
    label: '科幻概念',
    example: '未来城市的夜景，高楼大厦上有霓虹灯广告牌，飞行汽车穿梭其中，赛博朋克风格',
  },
  {
    icon: '🎨',
    label: '油画艺术',
    example: '一位老人坐在咖啡馆窗边看书，阳光透过玻璃照在他脸上，温暖的印象派油画风格',
  },
  {
    icon: '🐉',
    label: '奇幻插画',
    example: '一条中国神龙在云雾缭绕的山峰间飞翔，鳞片在阳光下闪闪发光，水墨画与3D渲染结合',
  },
] as const

/** 图节点可视化 */
const PIPELINE_NODES = [
  { id: 'enhance', label: '提示词优化', desc: 'gpt-4o-mini', emoji: '✏️', color: '#1677ff' },
  { id: 'generate', label: '图片生成', desc: 'gpt-image-2', emoji: '🎨', color: '#eb2f96' },
]

const ImageGraph = () => {
  const [trace, setTrace] = useState<AgentRunTrace | null>(null)
  const [liveSteps, setLiveSteps] = useState<TraceStep[]>([])
  const [liveUsage, setLiveUsage] = useState<TokenUsageStats | null>(null)
  const [sessionUsage, setSessionUsage] = useState<TokenUsageStats>(emptyTokenUsage())
  const [imageResult, setImageResult] = useState<ImageResultPayload | null>(null)
  const [enhancedPrompt, setEnhancedPrompt] = useState('')

  const [size, setSize] = useState<ImageSize>('1024x1024')
  const [quality, setQuality] = useState<ImageQuality>('medium')
  const [messageApi, contextHolder] = message.useMessage()

  const transport = useMemo(
    () =>
      new AgentDebugChatTransport({
        api: IMAGE_GRAPH_API_URL,
        onTrace: (t) => {
          setTrace(t)
          setLiveSteps(t.steps)
          setLiveUsage(t.usage)
          setSessionUsage((prev) => mergeTokenUsage(prev, t.usage))
          if (typeof t.output?.finalOutput === 'string') {
            setEnhancedPrompt(t.output.finalOutput)
          }
        },
        onTraceStep: (step) => setLiveSteps((prev) => [...prev, step]),
        onTraceUsage: (usage) => setLiveUsage(usage),
        onImageResult: (data) => setImageResult(data),
      }),
    []
  )

  // 每次生成前重置 transport 的 api 参数（带 size/quality query）
  const transportWithParams = useMemo(() => {
    return new AgentDebugChatTransport({
      api: `${IMAGE_GRAPH_API_URL}`,
      onTrace: (t) => {
        setTrace(t)
        setLiveSteps(t.steps)
        setLiveUsage(t.usage)
        setSessionUsage((prev) => mergeTokenUsage(prev, t.usage))
        if (typeof t.output?.finalOutput === 'string') {
          setEnhancedPrompt(t.output.finalOutput)
        }
      },
      onTraceStep: (step) => setLiveSteps((prev) => [...prev, step]),
      onTraceUsage: (usage) => setLiveUsage(usage),
      onImageResult: (data) => setImageResult(data),
      // 把 size/quality 通过 body 传递，需要在 sendMessage 时附带
      // 由于 AgentDebugChatTransport 直接 POST messages，我们通过 prepareRequest 扩展
    })
  }, [size, quality])

  const { sendMessage, status } = useChat({ transport })

  const [input, setInput] = useState('')
  const isLoading = status === 'submitted' || status === 'streaming'

  const activeNode = useMemo(() => {
    if (!isLoading) return null
    for (let i = liveSteps.length - 1; i >= 0; i--) {
      const step = liveSteps[i]
      for (const node of PIPELINE_NODES) {
        if (step.name.includes(node.id) && step.kind === 'tool_call') return node.id
      }
    }
    return null
  }, [liveSteps, isLoading])

  const submit = (text?: string) => {
    const msg = (text ?? input).trim()
    if (!msg || isLoading) return
    setLiveSteps([])
    setLiveUsage(null)
    setTrace(null)
    setImageResult(null)
    setEnhancedPrompt('')
    // 通过自定义 body 附加 size/quality 参数
    sendMessage(
      { text: msg },
      {
        body: { size, quality },
      }
    )
    setInput('')
  }

  const onKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      submit()
    }
  }

  const downloadImage = async () => {
    if (!imageResult) return
    const filename = `gpt-image-2-${Date.now()}.png`
    if (imageResult.b64) {
      const link = document.createElement('a')
      link.href = `data:image/png;base64,${imageResult.b64}`
      link.download = filename
      link.click()
    } else if (imageResult.url) {
      // URL 模式：fetch 后转成 blob 下载，避免浏览器直接跳转
      try {
        const res = await fetch(imageResult.url)
        const blob = await res.blob()
        const link = document.createElement('a')
        link.href = URL.createObjectURL(blob)
        link.download = filename
        link.click()
        URL.revokeObjectURL(link.href)
      } catch {
        // 跨域或链接失效时，直接在新标签打开
        window.open(imageResult.url, '_blank')
      }
    }
  }

  const copyPrompt = () => {
    const text = imageResult?.revisedPrompt || enhancedPrompt
    if (!text) return
    navigator.clipboard.writeText(text).then(() => messageApi.success('已复制提示词'))
  }

  const hasResult = !!imageResult
  const nodeCallCount = liveSteps.filter((s) => s.kind === 'tool_call').length
  const isGenerating = activeNode === 'generate'

  return (
    <div className={style.page}>
      {contextHolder}

      {/* ── 顶部栏 ─────────────────────────────────────── */}
      <div className={style.header}>
        <div className={style.headerLeft}>
          <span className={style.headerDot} />
          <span className={style.headerTitle}>图片生成图</span>
          <Tag color="magenta">gpt-image-2</Tag>
          <Tag color="purple">StateGraph · Pipeline</Tag>
          {isLoading && activeNode && (
            <Tag color="processing">
              {PIPELINE_NODES.find((n) => n.id === activeNode)?.label ?? activeNode}
              {isGenerating && '中…'}
            </Tag>
          )}
          {nodeCallCount > 0 && <Tag color="blue">节点 {nodeCallCount}/2</Tag>}
          {(liveUsage?.totalTokens ?? trace?.usage.totalTokens ?? 0) > 0 && (
            <Tag color="geekblue">
              {(liveUsage ?? trace?.usage)?.totalTokens.toLocaleString('zh-CN')} tok
            </Tag>
          )}
        </div>
        <div className={style.headerRight}>
          <span className={style.headerSub}>enhance（gpt-4o-mini）→ generate（gpt-image-2）</span>
        </div>
      </div>

      {/* ── 主体 ───────────────────────────────────────── */}
      <div className={style.body}>
        <div className={style.main}>

          {/* 欢迎区 */}
          {!hasResult && !isLoading && (
            <div className={style.welcome}>
              {/* 管道图 */}
              <div className={style.pipeline}>
                <div className={style.pipelineTitle}>图结构</div>
                <div className={style.pipelineFlow}>
                  <div className={`${style.pNode} ${style.nStart}`}>
                    <span>▶ START</span>
                  </div>
                  {PIPELINE_NODES.map((node) => (
                    <div key={node.id} className={style.pipelineStep}>
                      <div className={style.pArrow}>→</div>
                      <div className={style.pNode} style={{ borderColor: node.color, color: node.color }}>
                        <span className={style.pEmoji}>{node.emoji}</span>
                        <span className={style.pLabel}>{node.label}</span>
                        <span className={style.pDesc}>{node.desc}</span>
                      </div>
                    </div>
                  ))}
                  <div className={style.pipelineStep}>
                    <div className={style.pArrow}>→</div>
                    <div className={`${style.pNode} ${style.nEnd}`}>
                      <span>⏹ END</span>
                    </div>
                  </div>
                </div>
              </div>

              <p className={style.welcomeDesc}>
                描述你想生成的图片，<code>enhance</code> 节点先用 LLM 优化描述，
                再由 <code>gpt-image-2</code> 生成高质量图片。
              </p>

              <div className={style.demoGrid}>
                {DEMO_CASES.map((c) => (
                  <button
                    key={c.label}
                    className={style.demoCard}
                    onClick={() => submit(c.example)}
                  >
                    <span className={style.demoIcon}>{c.icon}</span>
                    <div>
                      <div className={style.demoLabel}>{c.label}</div>
                      <div className={style.demoExample}>"{c.example.slice(0, 28)}…"</div>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* 执行中 */}
          {isLoading && !hasResult && (
            <div className={style.loadingWrap}>
              <div className={style.pipeline}>
                <div className={style.pipelineTitle}>执行中</div>
                <div className={style.pipelineFlow}>
                  <div className={`${style.pNode} ${style.nStart}`}><span>▶ START</span></div>
                  {PIPELINE_NODES.map((node) => {
                    const done = liveSteps.some(
                      (s) => s.name.includes(node.id) && s.kind === 'tool_output'
                    )
                    const running = activeNode === node.id
                    return (
                      <div key={node.id} className={style.pipelineStep}>
                        <div className={style.pArrow}>→</div>
                        <div
                          className={`${style.pNode} ${done ? style.nDone : running ? style.nRunning : ''}`}
                          style={{ borderColor: (done || running) ? node.color : undefined, color: (done || running) ? node.color : undefined }}
                        >
                          <span className={style.pEmoji}>{done ? '✅' : running ? '⏳' : node.emoji}</span>
                          <span className={style.pLabel}>{node.label}</span>
                        </div>
                      </div>
                    )
                  })}
                  <div className={style.pipelineStep}>
                    <div className={style.pArrow}>→</div>
                    <div className={`${style.pNode} ${style.nEnd}`}><span>⏹ END</span></div>
                  </div>
                </div>
              </div>

              {enhancedPrompt && (
                <div className={style.enhancedWrap}>
                  <div className={style.enhancedLabel}>✏️ 优化后的提示词</div>
                  <div className={style.enhancedText}>
                    {enhancedPrompt}
                    {activeNode === 'enhance' && <span className={style.cursor} />}
                  </div>
                </div>
              )}

              {isGenerating && (
                <div className={style.generatingHint}>
                  <div className={style.spinner} />
                  <span>gpt-image-2 生成中，通常需要 10～30 秒…</span>
                </div>
              )}
            </div>
          )}

          {/* 结果区 */}
          {hasResult && (
            <div className={style.resultWrap}>
              <div className={style.resultImageWrap}>
                <img
                  className={style.resultImage}
                  src={
                    imageResult!.url
                      ? imageResult!.url
                      : `data:image/png;base64,${imageResult!.b64}`
                  }
                  alt="generated"
                />
              </div>

              <div className={style.resultMeta}>
                <div className={style.resultMetaRow}>
                  <Tag color="magenta">gpt-image-2</Tag>
                  <Tag>{imageResult!.size}</Tag>
                  <Tag color="purple">{quality}</Tag>
                </div>

                {(imageResult!.revisedPrompt || enhancedPrompt) && (
                  <div className={style.promptBox}>
                    <div className={style.promptLabel}>
                      {imageResult!.revisedPrompt ? '修订后的提示词' : '优化后的提示词'}
                    </div>
                    <div className={style.promptText}>
                      {imageResult!.revisedPrompt || enhancedPrompt}
                    </div>
                  </div>
                )}

                <div className={style.resultActions}>
                  <Button type="primary" onClick={downloadImage}>下载图片</Button>
                  <Button onClick={copyPrompt}>复制提示词</Button>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* 右侧 trace 面板 */}
        <aside className={style.traceAside}>
          <div className={style.traceAsideTitle}>执行详情</div>
          <RunTracePanel
            trace={trace}
            liveSteps={liveSteps}
            liveUsage={liveUsage}
            sessionUsage={sessionUsage}
            loading={isLoading}
          />
        </aside>
      </div>

      {/* ── 输入区 ─────────────────────────────────────── */}
      <div className={style.inputWrap}>
        {/* 参数选择 */}
        <div className={style.paramRow}>
          <div className={style.paramItem}>
            <span className={style.paramLabel}>尺寸</span>
            <Radio.Group
              size="small"
              value={size}
              onChange={(e) => setSize(e.target.value)}
              optionType="button"
              buttonStyle="solid"
            >
              {SIZE_OPTIONS.map((o) => (
                <Radio.Button key={o.value} value={o.value}>{o.label}</Radio.Button>
              ))}
            </Radio.Group>
          </div>
          <div className={style.paramItem}>
            <span className={style.paramLabel}>质量</span>
            <Radio.Group
              size="small"
              value={quality}
              onChange={(e) => setQuality(e.target.value)}
              optionType="button"
              buttonStyle="solid"
            >
              {QUALITY_OPTIONS.map((o) => (
                <Radio.Button key={o.value} value={o.value}>{o.label}</Radio.Button>
              ))}
            </Radio.Group>
          </div>
        </div>

        <form
          className={style.inputBar}
          onSubmit={(e) => {
            e.preventDefault()
            submit()
          }}
        >
          <TextArea
            className={style.textarea}
            autoSize={{ minRows: 1, maxRows: 5 }}
            placeholder="描述你想生成的图片，支持中英文（Enter 发送）"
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
          enhance 节点优化提示词 → gpt-image-2 生成图片，右侧面板展示节点执行详情。
        </p>
      </div>
    </div>
  )
}

export default memo(ImageGraph)
