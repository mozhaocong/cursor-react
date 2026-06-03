import { Button, Input, InputNumber, Tag, Tooltip, message } from 'antd'
import { memo, useRef, useState } from 'react'

import { API } from '@/shared/api'
import style from './index.module.less'

const { TextArea } = Input

const EMBEDDING_API_URL = API.embedding

interface EmbeddingItem {
  index: number
  text: string
  embedding: number[]
}

interface EmbeddingResult {
  model: string
  dimensions: number
  embeddings: EmbeddingItem[]
  usage: { prompt_tokens: number; total_tokens: number }
  similarityMatrix: number[][]
}

function getSimilarityColor(value: number): string {
  if (value >= 0.95) return '#10a37f'
  if (value >= 0.8) return '#52c41a'
  if (value >= 0.6) return '#faad14'
  if (value >= 0.4) return '#fa8c16'
  return '#ff4d4f'
}

function getSimilarityLabel(value: number): string {
  if (value >= 0.95) return '极高'
  if (value >= 0.8) return '高'
  if (value >= 0.6) return '中'
  if (value >= 0.4) return '低'
  return '极低'
}

const Embedding = () => {
  const [texts, setTexts] = useState<string[]>(['', ''])
  const [dimensions, setDimensions] = useState<number | undefined>(undefined)
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState<EmbeddingResult | null>(null)
  const [expandedIndex, setExpandedIndex] = useState<number | null>(null)
  const resultRef = useRef<HTMLDivElement>(null)

  const addText = () => {
    if (texts.length >= 10) return
    setTexts([...texts, ''])
  }

  const removeText = (idx: number) => {
    if (texts.length <= 1) return
    setTexts(texts.filter((_, i) => i !== idx))
  }

  const updateText = (idx: number, val: string) => {
    const next = [...texts]
    next[idx] = val
    setTexts(next)
  }

  const handleSubmit = async () => {
    const validTexts = texts.map((t) => t.trim()).filter(Boolean)
    if (validTexts.length === 0) {
      message.warning('请输入至少一段文本')
      return
    }

    setLoading(true)
    setResult(null)
    setExpandedIndex(null)

    try {
      const res = await fetch(EMBEDDING_API_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ texts: validTexts, dimensions }),
      })

      if (!res.ok) {
        const err = await res.json()
        throw new Error(err.error ?? '请求失败')
      }

      const data: EmbeddingResult = await res.json()
      setResult(data)
      setTimeout(() => {
        resultRef.current?.scrollIntoView({ behavior: 'smooth' })
      }, 100)
    } catch (e: unknown) {
      message.error(e instanceof Error ? e.message : '未知错误')
    } finally {
      setLoading(false)
    }
  }

  const copyEmbedding = (embedding: number[]) => {
    navigator.clipboard.writeText(JSON.stringify(embedding))
    message.success('已复制向量到剪贴板')
  }

  const validCount = texts.filter((t) => t.trim()).length

  return (
    <div className={style.page}>
      {/* 顶部标题栏 */}
      <div className={style.header}>
        <div className={style.headerLeft}>
          <span className={style.headerTitle}>文本向量化</span>
          <Tag color="blue" className={style.modelTag}>
            text-embedding-3-small
          </Tag>
        </div>
        <span className={style.headerDesc}>将文本转换为高维向量，支持相似度分析</span>
      </div>

      <div className={style.body}>
        {/* 左侧输入区 */}
        <div className={style.inputSection}>
          <div className={style.sectionTitle}>
            <span>输入文本</span>
            <span className={style.sectionHint}>最多 10 段，留空的行将被跳过</span>
          </div>

          <div className={style.textList}>
            {texts.map((text, idx) => (
              <div key={idx} className={style.textItem}>
                <div className={style.textItemLabel}>
                  <span className={style.textBadge}>{idx + 1}</span>
                </div>
                <TextArea
                  className={style.textarea}
                  autoSize={{ minRows: 2, maxRows: 6 }}
                  placeholder={`请输入第 ${idx + 1} 段文本…`}
                  value={text}
                  onChange={(e) => updateText(idx, e.target.value)}
                />
                {texts.length > 1 && (
                  <button className={style.removeBtn} onClick={() => removeText(idx)}>
                    ×
                  </button>
                )}
              </div>
            ))}
          </div>

          <div className={style.controls}>
            <Button
              className={style.addBtn}
              onClick={addText}
              disabled={texts.length >= 10}
              icon={<span>+</span>}
            >
              添加文本段
            </Button>

            <div className={style.dimControl}>
              <span className={style.dimLabel}>维度（可选）</span>
              <Tooltip title="默认 1536 维，可指定较小维度（如 256/512）以节省空间，精度略有下降">
                <InputNumber
                  className={style.dimInput}
                  min={64}
                  max={1536}
                  step={64}
                  placeholder="默认 1536"
                  value={dimensions}
                  onChange={(v) => setDimensions(v ?? undefined)}
                />
              </Tooltip>
            </div>
          </div>

          <Button
            type="primary"
            size="large"
            className={style.submitBtn}
            loading={loading}
            disabled={validCount === 0}
            onClick={handleSubmit}
          >
            {loading ? '向量化中…' : `生成嵌入向量（${validCount} 段）`}
          </Button>
        </div>

        {/* 右侧结果区 */}
        <div className={style.resultSection} ref={resultRef}>
          {!result && !loading && (
            <div className={style.emptyResult}>
              <div className={style.emptyIcon}>⟨v⟩</div>
              <p className={style.emptyText}>输入文本后点击「生成嵌入向量」</p>
              <p className={style.emptyHint}>支持多段文本的余弦相似度对比分析</p>
            </div>
          )}

          {result && (
            <>
              {/* 统计信息 */}
              <div className={style.stats}>
                <div className={style.statCard}>
                  <span className={style.statValue}>{result.dimensions}</span>
                  <span className={style.statLabel}>向量维度</span>
                </div>
                <div className={style.statCard}>
                  <span className={style.statValue}>{result.embeddings.length}</span>
                  <span className={style.statLabel}>文本数量</span>
                </div>
                <div className={style.statCard}>
                  <span className={style.statValue}>{result.usage.total_tokens}</span>
                  <span className={style.statLabel}>Token 消耗</span>
                </div>
                <div className={style.statCard}>
                  <span className={style.statValue} style={{ fontSize: 11 }}>
                    {result.model}
                  </span>
                  <span className={style.statLabel}>模型</span>
                </div>
              </div>

              {/* 相似度矩阵（仅多段时显示） */}
              {result.embeddings.length > 1 && (
                <div className={style.matrixSection}>
                  <div className={style.sectionTitle}>余弦相似度矩阵</div>
                  <div className={style.matrixWrap}>
                    <table className={style.matrix}>
                      <thead>
                        <tr>
                          <th className={style.matrixCorner} />
                          {result.embeddings.map((_, j) => (
                            <th key={j} className={style.matrixHead}>
                              #{j + 1}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {result.similarityMatrix.map((row, i) => (
                          <tr key={i}>
                            <td className={style.matrixRowLabel}>#{i + 1}</td>
                            {row.map((val, j) => (
                              <Tooltip
                                key={j}
                                title={`文本 ${i + 1} 与文本 ${j + 1} 的相似度：${val.toFixed(4)}（${getSimilarityLabel(val)}）`}
                              >
                                <td
                                  className={style.matrixCell}
                                  style={{
                                    background:
                                      i === j
                                        ? '#f0f0f0'
                                        : `${getSimilarityColor(val)}22`,
                                    color: i === j ? '#999' : getSimilarityColor(val),
                                    fontWeight: i === j ? 400 : 600,
                                  }}
                                >
                                  {i === j ? '—' : val.toFixed(3)}
                                </td>
                              </Tooltip>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {/* 最大相似度对 */}
                  {result.embeddings.length >= 2 && (() => {
                    let maxVal = -1
                    let maxI = 0
                    let maxJ = 1
                    for (let i = 0; i < result.similarityMatrix.length; i++) {
                      for (let j = i + 1; j < result.similarityMatrix[i].length; j++) {
                        if (result.similarityMatrix[i][j] > maxVal) {
                          maxVal = result.similarityMatrix[i][j]
                          maxI = i
                          maxJ = j
                        }
                      }
                    }
                    return (
                      <div className={style.maxSimilarity}>
                        <span>最相似：</span>
                        <Tag color={getSimilarityColor(maxVal)}>
                          #{maxI + 1} & #{maxJ + 1}
                        </Tag>
                        <span style={{ color: getSimilarityColor(maxVal), fontWeight: 600 }}>
                          {maxVal.toFixed(4)}
                        </span>
                        <span className={style.simLabel}>
                          ({getSimilarityLabel(maxVal)})
                        </span>
                      </div>
                    )
                  })()}
                </div>
              )}

              {/* 向量详情列表 */}
              <div className={style.vectorList}>
                <div className={style.sectionTitle}>嵌入向量详情</div>
                {result.embeddings.map((item) => (
                  <div key={item.index} className={style.vectorCard}>
                    <div className={style.vectorHeader}>
                      <div className={style.vectorMeta}>
                        <span className={style.vectorBadge}>#{item.index + 1}</span>
                        <span className={style.vectorText}>{item.text}</span>
                      </div>
                      <div className={style.vectorActions}>
                        <Button
                          size="small"
                          onClick={() =>
                            setExpandedIndex(expandedIndex === item.index ? null : item.index)
                          }
                        >
                          {expandedIndex === item.index ? '收起' : '展开向量'}
                        </Button>
                        <Button
                          size="small"
                          type="primary"
                          ghost
                          onClick={() => copyEmbedding(item.embedding)}
                        >
                          复制
                        </Button>
                      </div>
                    </div>

                    {/* 向量预览条 */}
                    <div className={style.vectorPreview}>
                      {item.embedding.slice(0, 32).map((v, i) => (
                        <div
                          key={i}
                          className={style.vectorBar}
                          style={{
                            height: `${Math.abs(v) * 40 + 2}px`,
                            background: v >= 0 ? '#10a37f' : '#ff4d4f',
                            opacity: 0.6 + Math.abs(v) * 0.4,
                          }}
                          title={`[${i}]: ${v.toFixed(6)}`}
                        />
                      ))}
                      <span className={style.vectorPreviewHint}>
                        前 32 维预览 / 共 {item.embedding.length} 维
                      </span>
                    </div>

                    {/* 展开的完整向量 */}
                    {expandedIndex === item.index && (
                      <div className={style.vectorFull}>
                        <div className={style.vectorGrid}>
                          {item.embedding.slice(0, 128).map((v, i) => (
                            <span
                              key={i}
                              className={style.vectorVal}
                              style={{ color: v >= 0 ? '#10a37f' : '#ff4d4f' }}
                            >
                              <span className={style.vectorIdx}>[{i}]</span>
                              {v.toFixed(5)}
                            </span>
                          ))}
                        </div>
                        {item.embedding.length > 128 && (
                          <p className={style.vectorMore}>
                            … 仅展示前 128 维，完整 {item.embedding.length} 维可通过「复制」获取
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  )
}

export default memo(Embedding)
