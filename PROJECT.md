# React 前端项目规范

> 供 AI Agent 快速理解本项目的架构、约定与扩展方式。  
> 构建工具 **@ht/react-cli**（rsbuild），UI **Ant Design 6**，后端 **http://localhost:3015**。

---

## 1. 项目概览

本项目是工具应用的前端界面，包含两类页面：

| 类型 | 页面 | 说明 |
|------|------|------|
| **AI 对话/演示** | Agent、OpenAi、MultiAgent、LangGraph、ImageGraph、RagGraph | 与 Hono 后端 NDJSON 流通信 |
| **向量/知识库** | Embedding、Qdrant、KnowledgeBase | REST JSON 调用 |
| **纯前端工具** | imageCompression、pdfCompression | 浏览器本地处理，无后端 |
| **Electron 演示** | NodeOperate | IPC 通信 |

---

## 2. 技术栈

| 类别 | 技术 |
|------|------|
| 框架 | React 18 |
| 构建 | `@ht/react-cli`（rsbuild） |
| UI | Ant Design 6、`@ht/components-*` |
| AI 对话 | `@ai-sdk/react`（`useChat` + `HttpChatTransport`） |
| Markdown | `react-markdown` |
| JSON 展示 | `@uiw/react-json-view` |
| 本地工具 | `browser-image-compression`、`pica`、`pdf-lib`、`pdfjs-dist` |

---

## 3. 目录结构

```
react/
├── package.json
├── tsconfig.json                 # extends @ht/react-cli，baseUrl: "."
└── src/
    ├── react.d.ts                # 全局类型：*.module.less、Electron ipcRenderer
    ├── layout/
    │   └── index.tsx             # 顶栏 Menu + Outlet
    ├── router/
    │   └── index.tsx             # 路由表 children[]
    ├── shared/                   # ★ 公共层（见第 4 节）
    │   ├── api.ts
    │   ├── agentStream.ts
    │   ├── transport.ts
    │   └── utils.ts
    ├── components/               # ★ 可复用 UI 组件（见第 5 节）
    │   ├── RunTracePanel/
    │   ├── FlowChart/
    │   ├── ExecutionPipeline/
    │   ├── TokenUsageCard/
    │   ├── JsonViewer/
    │   └── toolMeta.ts
    └── view/                     # 业务页面（见第 6 节）
        ├── Agent/
        ├── OpenAi/
        ├── MultiAgent/
        ├── LangGraph/
        ├── ImageGraph/
        ├── RagGraph/
        ├── Embedding/
        ├── Qdrant/
        ├── KnowledgeBase/
        ├── imageCompression/
        ├── pdfCompression/
        └── NodeOperate/
```

### 分层规则

```
view/<Feature>/     → 业务页面，禁止跨 view 引用
shared/             → API 地址、协议类型、Transport、通用工具
components/         → 与业务无关的可复用 UI
```

**禁止：** `view/A` import `view/B` 的组件或逻辑。  
**允许：** 任意 view import `@/shared/*`、`@/components/*`。

---

## 4. 公共模块 `shared/`

| 文件 | 职责 |
|------|------|
| `api.ts` | `API_BASE` + `API` 对象，**所有 API 地址唯一来源** |
| `agentStream.ts` | NDJSON 协议类型（与后端 `protocol.ts` 对齐）、`emptyTokenUsage`、`mergeTokenUsage` |
| `transport.ts` | `AgentDebugChatTransport`：解析 NDJSON → `UIMessageChunk` + 副作用回调 |
| `utils.ts` | `getMessageText`、`getScoreColor` |

### API 常量

```typescript
API.chat              // POST /openAi/chat
API.agent             // POST /openAi/agent
API.agentMeta         // GET  /openAi/meta
API.langGraph         // POST /openAi/lang-graph
API.multiAgent        // POST /openAi/multi-agent
API.imageGraph        // POST /openAi/image-graph
API.ragGraph          // POST /openAi/rag-graph
API.embedding         // POST /openAi/embedding
API.qdrantCollections // GET  /qdrant/collections
API.qdrantBase        // http://localhost:3015
```

**禁止在 view 中硬编码 `localhost:3015`。**

---

## 5. 公共组件 `components/`

| 组件 | 用途 | 使用页面 |
|------|------|----------|
| `RunTracePanel` | Trace 调试侧栏（执行链路、Token、JSON） | Agent、MultiAgent、LangGraph、ImageGraph、RagGraph |
| `FlowChart` | 流程图弹窗/概览 | Agent（顶栏）、RunTracePanel 内部 |
| `ExecutionPipeline` | 步骤时间线 | RunTracePanel 内部 |
| `TokenUsageCard` | Token 统计卡片 | RunTracePanel 内部 |
| `JsonViewer` | JSON 树形展示 | Qdrant、RunTracePanel 内部 |
| `toolMeta.ts` | 工具调用元数据解析 | FlowChart、ExecutionPipeline |

新增可复用 UI 放 `components/`，不要放在某个 `view/` 下。

---

## 6. 各页面职责

### 流式对话页（useChat + AgentDebugChatTransport）

| 页面 | API | 特色 |
|------|-----|------|
| **Agent** | `API.agent` + `API.agentMeta` | 天气卡片、FlowChart 顶栏、工具演示 |
| **OpenAi** | `API.chat` | 附件上传、AI 生图、文件/zip 下载 |
| **MultiAgent** | `API.multiAgent` | 分诊 handoff 演示 |
| **LangGraph** | `API.langGraph` | ReAct 循环演示 |
| **ImageGraph** | `API.imageGraph` | 提示词优化 → 生图，size/quality 参数 |

#### 流式页通用状态模式

```typescript
const [trace, setTrace] = useState<AgentRunTrace | null>(null)
const [liveSteps, setLiveSteps] = useState<TraceStep[]>([])
const [liveUsage, setLiveUsage] = useState<TokenUsageStats | null>(null)
const [sessionUsage, setSessionUsage] = useState(emptyTokenUsage())

const transport = useMemo(() => new AgentDebugChatTransport({
  api: API.xxx,
  onTrace: (t) => { setTrace(t); setLiveSteps(t.steps); ... },
  onTraceStep: (step) => setLiveSteps(prev => [...prev, step]),
  onTraceUsage: (usage) => setLiveUsage(usage),
}), [])
const { sendMessage, status } = useChat({ transport })
```

#### OpenAi 特殊状态

- `messagesRef`：解决 transport 闭包过期
- `aiImgMap` / `aiFileMap`：`Map<msgId, payload[]>` 关联 AI 消息与图片/文件
- `pendingAiImagesRef` / `pendingAiFilesRef`：stream 初期暂存
- `sendMessage` body 可带 `attachments`

### RAG 页（独立 fetch 流）

| 页面 | API | 说明 |
|------|-----|------|
| **RagGraph** | `API.ragGraph` + `API.qdrantCollections` | 自维护 messages，用 `streamRagGraph()` 解析 NDJSON，不用 useChat |

### REST 页（fetch JSON）

| 页面 | API |
|------|-----|
| **Embedding** | `API.embedding` |
| **Qdrant** | `${API.qdrantBase}/qdrant/collections/*` |
| **KnowledgeBase** | `${API.qdrantBase}/openAi/knowledge/*` + `API.qdrantCollections` |

### 纯前端页

| 页面 | 说明 |
|------|------|
| **imageCompression** | 浏览器图片压缩，`_/` 下私有子组件 |
| **pdfCompression** | PDF 处理，`_/` 下私有子组件 |
| **NodeOperate** | Electron IPC 演示 |

---

## 7. 路由表

| path | 组件 | 加载 |
|------|------|------|
| `/` | Index | 同步 |
| `/OpenAi` | OpenAi | lazy |
| `/agent` | Agent | lazy |
| `/multi-agent` | MultiAgent | lazy |
| `/lang-graph` | LangGraph | lazy |
| `/image-graph` | ImageGraph | lazy |
| `/rag-graph` | RagGraph | lazy |
| `/embedding` | Embedding | lazy |
| `/qdrant` | Qdrant | lazy |
| `/knowledge-base` | KnowledgeBase | lazy |
| `/imageCompression` | imageCompression | lazy |
| `/pdfProcessing` | pdfCompression | lazy |
| `/NodeOperate` | NodeOperate | lazy |

新增页面：在 `router/index.tsx` 的 `children` 添加一项（lazy import + Suspense），layout 自动渲染菜单。

---

## 8. 与后端通信

### AgentDebugChatTransport 流程

```
useChat → POST api URL
  → AgentDebugChatTransport.processResponseStream
    → 按 \n 切行 → JSON.parse → AgentStreamLine
      → type: 'text'     → UIMessageChunk text-delta（聊天正文）
      → type: 'image_result' / 'file_result' / 'weather_card' → on* 回调
      → type: 'trace_*'  → onTrace / onTraceStep / onTraceUsage
```

### NDJSON 事件类型

| type | 前端处理 |
|------|----------|
| `text` | 聊天流式显示 |
| `weather_card` | Agent → WeatherCard 组件 |
| `image_result` | OpenAi / ImageGraph → 图片展示 |
| `file_result` | OpenAi → 下载卡片（单文件或 zip） |
| `trace_step` | RunTracePanel 步骤；RagGraph 另解析检索 docs |
| `trace_usage` | Token 统计 |
| `trace_final` | 完整 trace |

### FileResultPayload

```typescript
{
  filename: string       // report.md 或 project.zip
  content: string        // 文本 或 zip 的 base64
  mimeType: string
  size: number
  encoding?: 'text' | 'base64'
  fileCount?: number     // zip 内文件数
  entries?: string[]     // zip 内路径列表
}
```

---

## 9. 代码规范

### Import 路径

```typescript
import { API } from '@/shared/api'
import type { AgentRunTrace } from '@/shared/agentStream'
import { AgentDebugChatTransport } from '@/shared/transport'
import { RunTracePanel } from '@/components/RunTracePanel'
import { WeatherCard } from './weather-card/WeatherCard'  // view 内直接引用源文件
```

- **`@/`** 别名 → `src/`
- 样式：`import style from './index.module.less'`（CSS Modules）
- **禁止**创建仅做 `export { X } from './X'` 的 index.ts，直接 import 源文件
- **禁止** view 之间互相 import

### 组件导出

```typescript
export default memo(Component)
```

### 状态管理

- 无 Redux/Zustand，纯 `useState` + `useRef` + `useMemo`
- transport 用 `useMemo(() => new AgentDebugChatTransport({...}), [])` 创建一次
- 长耗时回调通过 `ref` 访问最新 state（如 OpenAi 的 `messagesRef`）

### UI 交互

- Enter 发送，Shift+Enter 换行
- `isLoading = status === 'submitted' || status === 'streaming'`
- 中文 UI 文案
- Layout 使用 `ConfigProvider locale={zhCN}`

### 其他

- 最小化 diff，不做无关改动
- 超过 2 个参数的公共函数用 options 对象
- 删除未使用的 import、变量、文件
- `axios` 在 package.json 中但 src 未使用，新代码用原生 `fetch`

---

## 10. 开发命令

```bash
yarn reactRsBuildDev      # 开发服务器
yarn reactRsBuildBuild    # 生产构建
yarn sever                # 用 dist 启动静态服务
```

后端需同时运行：

```bash
cd ../hono && npm run hono-dev
```

---

## 11. 新增功能指南

### 新增 AI 演示页

1. 创建 `view/<Feature>/index.tsx` + `index.module.less`
2. 在 `router/index.tsx` 添加 lazy 路由
3. 使用 `AgentDebugChatTransport` + `useChat`，API 从 `API.*` 导入
4. 需要 Trace 侧栏 → import `RunTracePanel` from `@/components/RunTracePanel`
5. 在后端 `hono/PROJECT.md` 对应模块添加 API

### 新增 REST 管理页

1. 创建 view 目录
2. 所有 fetch URL 从 `API.*` 或 `API.qdrantBase` 拼接
3. 使用 antd Form/Table 等组件

### 处理新的 NDJSON 事件

1. 后端扩展 `AgentStreamLine`（`hono/shared/protocol.ts`）
2. 前端同步 `react/shared/agentStream.ts`
3. 在 `transport.ts` 添加 `on*` 回调
4. 在对应 view 的 transport 配置中处理

### 新增公共组件

1. 放 `components/<Name>/`
2. 直接从源文件 export，不建 re-export index（除非有多文件聚合导出需求）
3. 类型从 `@/shared/agentStream` 导入，不依赖 view

---

## 12. 与后端协作

| 约定 | 说明 |
|------|------|
| 类型同步 | `agentStream.ts` ↔ `hono/shared/protocol.ts`，改一处需改另一处 |
| API 地址 | 前端 `shared/api.ts`，后端路由 `openAi/index.ts` |
| UIMessage | `{ role: 'user'\|'assistant', parts: [{ type: 'text', text: string }] }` |
| 附件格式 | `{ type: 'image'\|'file', data, name, mimeType }` |

### 模块对照

| 前端页面 | 后端模块 | API 路径 |
|----------|----------|----------|
| Agent | agent | /openAi/agent |
| OpenAi | chat | /openAi/chat |
| MultiAgent | multiAgent | /openAi/multi-agent |
| LangGraph | langGraph | /openAi/lang-graph |
| ImageGraph | imageGraph | /openAi/image-graph |
| RagGraph | ragGraph | /openAi/rag-graph |
| Embedding | embedding | /openAi/embedding |
| KnowledgeBase | knowledgeBase | /openAi/knowledge/* |
| Qdrant | qdrant | /qdrant/* |
