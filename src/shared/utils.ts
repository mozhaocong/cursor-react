// ── 公共工具函数 ──────────────────────────────────────────────────────────────

/**
 * 从 UIMessage parts 数组中提取纯文本内容
 */
export function getMessageText(parts: { type: string; text?: string }[]): string {
  return parts
    .filter((p): p is { type: 'text'; text: string } => p.type === 'text')
    .map((p) => p.text)
    .join('')
}

/**
 * 根据相似度/相关度分数返回颜色（用于 Qdrant 搜索结果、RAG 检索文档等）
 */
export function getScoreColor(score: number): string {
  if (score >= 0.85) return '#10a37f'
  if (score >= 0.65) return '#52c41a'
  if (score >= 0.45) return '#faad14'
  return '#ff7a45'
}
