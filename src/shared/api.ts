// ── 统一 API 地址 ─────────────────────────────────────────────────────────────
// 所有视图组件应从此处引入接口地址，避免硬编码散落各文件

export const API_BASE = 'http://localhost:3015'

export const API = {
  // Chat
  chat: `${API_BASE}/openAi/chat`,
  // Agent
  agent: `${API_BASE}/openAi/agent`,
  agentMeta: `${API_BASE}/openAi/meta`,
  // LangGraph
  langGraph: `${API_BASE}/openAi/lang-graph`,
  // Multi-Agent
  multiAgent: `${API_BASE}/openAi/multi-agent`,
  // Image Graph
  imageGraph: `${API_BASE}/openAi/image-graph`,
  // RAG Graph
  ragGraph: `${API_BASE}/openAi/rag-graph`,
  // Embedding
  embedding: `${API_BASE}/openAi/embedding`,
  // Qdrant
  qdrantCollections: `${API_BASE}/qdrant/collections`,
  qdrantBase: API_BASE,
} as const
