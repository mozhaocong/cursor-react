// ── AgentDebugChatTransport ───────────────────────────────────────────────────
// 解析 NDJSON 流，将各类型事件分发给对应回调。
// Agent / LangGraph / MultiAgent / ImageGraph / OpenAi 共用此 transport。

import {
  HttpChatTransport,
  type HttpChatTransportInitOptions,
  type UIMessage,
  type UIMessageChunk,
} from 'ai'

import type {
  AgentRunTrace,
  AgentStreamLine,
  FileResultPayload,
  ImageResultPayload,
  TokenUsageStats,
  WeatherCardPayload,
} from './agentStream'

export type AgentDebugTransportOptions<UI_MESSAGE extends UIMessage> =
  HttpChatTransportInitOptions<UI_MESSAGE> & {
    onTrace?: (trace: AgentRunTrace) => void
    onTraceStep?: (step: AgentRunTrace['steps'][number]) => void
    onTraceUsage?: (usage: TokenUsageStats) => void
    onWeatherCard?: (data: WeatherCardPayload) => void
    onImageResult?: (data: ImageResultPayload) => void
    onFileResult?: (data: FileResultPayload) => void
  }

export class AgentDebugChatTransport<
  UI_MESSAGE extends UIMessage,
> extends HttpChatTransport<UI_MESSAGE> {
  private readonly onTrace?: (trace: AgentRunTrace) => void
  private readonly onTraceStep?: (step: AgentRunTrace['steps'][number]) => void
  private readonly onTraceUsage?: (usage: TokenUsageStats) => void
  private readonly onWeatherCard?: (data: WeatherCardPayload) => void
  private readonly onImageResult?: (data: ImageResultPayload) => void
  private readonly onFileResult?: (data: FileResultPayload) => void

  constructor(options: AgentDebugTransportOptions<UI_MESSAGE> = {}) {
    const { onTrace, onTraceStep, onTraceUsage, onWeatherCard, onImageResult, onFileResult, ...rest } = options
    super(rest)
    this.onTrace = onTrace
    this.onTraceStep = onTraceStep
    this.onTraceUsage = onTraceUsage
    this.onWeatherCard = onWeatherCard
    this.onImageResult = onImageResult
    this.onFileResult = onFileResult
  }

  protected processResponseStream(
    stream: ReadableStream<Uint8Array>
  ): ReadableStream<UIMessageChunk> {
    let buffer = ''

    const lineStream = stream.pipeThrough(
      new TransformStream<Uint8Array, string>({
        transform(chunk, controller) {
          buffer += new TextDecoder().decode(chunk, { stream: true })
          const lines = buffer.split('\n')
          buffer = lines.pop() ?? ''
          for (const line of lines) {
            const trimmed = line.trim()
            if (trimmed) controller.enqueue(trimmed)
          }
        },
        flush(controller) {
          const trimmed = buffer.trim()
          if (trimmed) controller.enqueue(trimmed)
        },
      })
    )

    const onTrace = this.onTrace
    const onTraceStep = this.onTraceStep
    const onTraceUsage = this.onTraceUsage
    const onWeatherCard = this.onWeatherCard
    const onImageResult = this.onImageResult
    const onFileResult = this.onFileResult

    return lineStream.pipeThrough(
      new TransformStream<string, UIMessageChunk>({
        start(controller) {
          controller.enqueue({ type: 'start' })
          controller.enqueue({ type: 'start-step' })
          controller.enqueue({ type: 'text-start', id: 'text-1' })
        },
        transform(line, controller) {
          let parsed: AgentStreamLine
          try {
            parsed = JSON.parse(line) as AgentStreamLine
          } catch {
            controller.enqueue({ type: 'text-delta', id: 'text-1', delta: line })
            return
          }

          if (parsed.type === 'text') {
            controller.enqueue({ type: 'text-delta', id: 'text-1', delta: parsed.delta })
            return
          }
          if (parsed.type === 'weather_card') {
            onWeatherCard?.(parsed.data)
            return
          }
          if (parsed.type === 'image_result') {
            onImageResult?.(parsed.data)
            return
          }
          if (parsed.type === 'file_result') {
            onFileResult?.(parsed.data)
            return
          }
          if (parsed.type === 'trace_step') {
            onTraceStep?.(parsed.step)
            return
          }
          if (parsed.type === 'trace_usage') {
            onTraceUsage?.(parsed.usage)
            return
          }
          if (parsed.type === 'trace_final') {
            onTrace?.(parsed.trace)
            onTraceUsage?.(parsed.trace.usage)
          }
        },
        flush(controller) {
          controller.enqueue({ type: 'text-end', id: 'text-1' })
          controller.enqueue({ type: 'finish-step' })
          controller.enqueue({ type: 'finish' })
        },
      })
    )
  }
}
