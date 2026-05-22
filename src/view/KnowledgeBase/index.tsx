import {
  Button,
  Divider,
  Input,
  InputNumber,
  Modal,
  Popconfirm,
  Select,
  Slider,
  Table,
  Tabs,
  Tag,
  Tooltip,
  message,
} from 'antd'
import { memo, useCallback, useEffect, useRef, useState } from 'react'

import style from './index.module.less'

const BASE = 'http://localhost:3015'
const { TextArea } = Input

interface SearchResult {
  id: string | number
  score: number
  text: string
  metadata: Record<string, unknown>
}

interface KnowledgePoint {
  id: string | number
  payload?: { text?: string; _createdAt?: string; [key: string]: unknown }
}

const KnowledgeBase = () => {
  const [collections, setCollections] = useState<string[]>([])
  const [selectedCollection, setSelectedCollection] = useState<string>('')
  const [newCollectionName, setNewCollectionName] = useState('')
  const [initLoading, setInitLoading] = useState(false)

  /* 添加文本 */
  const [addTexts, setAddTexts] = useState<string[]>([''])
  const [addLoading, setAddLoading] = useState(false)

  /* 语义搜索 */
  const [query, setQuery] = useState('')
  const [searchLimit, setSearchLimit] = useState(5)
  const [scoreThreshold, setScoreThreshold] = useState<number>(0.3)
  const [searching, setSearching] = useState(false)
  const [searchResults, setSearchResults] = useState<SearchResult[]>([])
  const [searched, setSearched] = useState(false)
  const [resultModalOpen, setResultModalOpen] = useState(false)

  /* 数据列表 */
  const [points, setPoints] = useState<KnowledgePoint[]>([])
  const [pointsLoading, setPointsLoading] = useState(false)
  const [nextOffset, setNextOffset] = useState<string | number | undefined>(undefined)
  const [hasMore, setHasMore] = useState(false)
  const [selectedIds, setSelectedIds] = useState<Array<string | number>>([])

  const searchInputRef = useRef<HTMLTextAreaElement>(null)

  const fetchCollections = useCallback(async () => {
    try {
      const res = await fetch(`${BASE}/qdrant/collections`)
      if (!res.ok) return
      const data: Array<{ name: string }> = await res.json()
      setCollections(data.map((d) => d.name))
    } catch {
      /* ignore */
    }
  }, [])

  useEffect(() => {
    fetchCollections()
  }, [fetchCollections])

  const fetchPoints = useCallback(
    async (col: string, reset = true) => {
      if (!col) return
      setPointsLoading(true)
      try {
        const res = await fetch(`${BASE}/openAi/knowledge/list`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            collectionName: col,
            limit: 30,
            offset: reset ? undefined : nextOffset,
          }),
        })
        const data = await res.json()
        const pts: KnowledgePoint[] = data.points ?? []
        setPoints((prev) => (reset ? pts : [...prev, ...pts]))
        setNextOffset(data.next_page_offset ?? undefined)
        setHasMore(data.next_page_offset != null)
      } catch {
        message.error('获取数据失败')
      } finally {
        setPointsLoading(false)
      }
    },
    [nextOffset],
  )

  const handleSelectCollection = (name: string) => {
    setSelectedCollection(name)
    setSearchResults([])
    setSearched(false)
    setPoints([])
    setNextOffset(undefined)
    fetchPoints(name, true)
  }

  const handleInitCollection = async () => {
    const name = newCollectionName.trim()
    if (!name) return message.warning('请输入集合名称')
    setInitLoading(true)
    try {
      const res = await fetch(`${BASE}/openAi/knowledge/init`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ collectionName: name }),
      })
      if (!res.ok) throw new Error('创建失败')
      message.success(`集合「${name}」已就绪`)
      setNewCollectionName('')
      await fetchCollections()
      setSelectedCollection(name)
      fetchPoints(name, true)
    } catch (e: unknown) {
      message.error(e instanceof Error ? e.message : '操作失败')
    } finally {
      setInitLoading(false)
    }
  }

  const handleAddTexts = async () => {
    if (!selectedCollection) return message.warning('请先选择集合')
    const validTexts = addTexts.filter((t) => t.trim())
    if (validTexts.length === 0) return message.warning('请输入文本内容')
    setAddLoading(true)
    try {
      const res = await fetch(`${BASE}/openAi/knowledge/add`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          collectionName: selectedCollection,
          items: validTexts.map((text) => ({ text })),
        }),
      })
      if (!res.ok) throw new Error('添加失败')
      const data = await res.json()
      message.success(`已添加 ${data.count} 条，消耗 ${data.usage.total_tokens} tokens`)
      setAddTexts([''])
      fetchPoints(selectedCollection, true)
    } catch (e: unknown) {
      message.error(e instanceof Error ? e.message : '添加失败')
    } finally {
      setAddLoading(false)
    }
  }

  const handleSearch = async () => {
    if (!selectedCollection) return message.warning('请先选择集合')
    if (!query.trim()) return message.warning('请输入搜索内容')
    setSearching(true)
    setSearchResults([])
    setSearched(false)
    try {
      const res = await fetch(`${BASE}/openAi/knowledge/search`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          collectionName: selectedCollection,
          query: query.trim(),
          limit: searchLimit,
          scoreThreshold,
        }),
      })
      if (!res.ok) throw new Error('搜索失败')
      const data: SearchResult[] = await res.json()
      setSearchResults(data)
      setSearched(true)
      setResultModalOpen(true)
    } catch (e: unknown) {
      message.error(e instanceof Error ? e.message : '搜索失败')
    } finally {
      setSearching(false)
    }
  }

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSearch()
    }
  }

  const handleDeleteSelected = async () => {
    if (!selectedIds.length) return
    try {
      const res = await fetch(`${BASE}/openAi/knowledge/delete`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ collectionName: selectedCollection, ids: selectedIds }),
      })
      if (!res.ok) throw new Error('删除失败')
      message.success(`已删除 ${selectedIds.length} 条`)
      setSelectedIds([])
      fetchPoints(selectedCollection, true)
    } catch (e: unknown) {
      message.error(e instanceof Error ? e.message : '删除失败')
    }
  }

  const getScoreColor = (score: number) => {
    if (score >= 0.85) return '#10a37f'
    if (score >= 0.65) return '#52c41a'
    if (score >= 0.45) return '#faad14'
    return '#ff7a45'
  }

  const pointsColumns = [
    {
      title: 'ID',
      dataIndex: 'id',
      key: 'id',
      width: 100,
      render: (id: string | number) => (
        <Tooltip title={String(id)}>
          <span className={style.pointId}>{String(id).slice(0, 8)}…</span>
        </Tooltip>
      ),
    },
    {
      title: '文本内容',
      key: 'text',
      render: (_: unknown, r: KnowledgePoint) => (
        <span className={style.pointText}>{r.payload?.text ?? '—'}</span>
      ),
    },
    {
      title: '添加时间',
      key: 'createdAt',
      width: 160,
      render: (_: unknown, r: KnowledgePoint) => {
        const t = r.payload?._createdAt as string | undefined
        return t ? new Date(t).toLocaleString('zh-CN') : '—'
      },
    },
  ]

  return (
    <div className={style.page}>
      {/* 顶部标题 + 集合选择器 */}
      <div className={style.header}>
        <div className={style.headerLeft}>
          <span className={style.headerTitle}>智能知识库</span>
          <Tag color="blue">text-embedding-3-small</Tag>
          <Tag color="purple">Qdrant</Tag>
        </div>
        <div className={style.headerRight}>
          <span className={style.colLabel}>当前集合：</span>
          <Select
            className={style.colSelect}
            placeholder="选择集合"
            value={selectedCollection || undefined}
            onChange={handleSelectCollection}
            options={collections.map((c) => ({ value: c, label: c }))}
            allowClear
            onClear={() => {
              setSelectedCollection('')
              setPoints([])
              setSearchResults([])
              setSearched(false)
            }}
          />
          <Input
            className={style.newColInput}
            placeholder="新集合名称"
            value={newCollectionName}
            onChange={(e) => setNewCollectionName(e.target.value)}
            onPressEnter={handleInitCollection}
          />
          <Button loading={initLoading} onClick={handleInitCollection} disabled={!newCollectionName.trim()}>
            创建集合
          </Button>
        </div>
      </div>

      <div className={style.body}>
        {/* 左栏：添加文本 */}
        <div className={style.leftPanel}>
          <div className={style.panelTitle}>添加文本到知识库</div>
          <div className={style.textInputList}>
            {addTexts.map((text, idx) => (
              <div key={idx} className={style.textInputRow}>
                <TextArea
                  autoSize={{ minRows: 2, maxRows: 5 }}
                  placeholder={`段落 ${idx + 1}`}
                  value={text}
                  onChange={(e) => {
                    const next = [...addTexts]
                    next[idx] = e.target.value
                    setAddTexts(next)
                  }}
                />
                {addTexts.length > 1 && (
                  <button
                    className={style.removeBtn}
                    onClick={() => setAddTexts(addTexts.filter((_, i) => i !== idx))}
                  >
                    ×
                  </button>
                )}
              </div>
            ))}
          </div>
          <div className={style.addActions}>
            <Button
              size="small"
              onClick={() => setAddTexts([...addTexts, ''])}
              disabled={addTexts.length >= 20}
            >
              + 添加段落
            </Button>
          </div>
          <Button
            type="primary"
            block
            loading={addLoading}
            onClick={handleAddTexts}
            disabled={!selectedCollection}
            className={style.addBtn}
          >
            {addLoading ? '嵌入并写入中…' : '嵌入并存储'}
          </Button>
        </div>

        {/* 右栏：搜索 + 数据列表 */}
        <div className={style.rightPanel}>
          {!selectedCollection ? (
            <div className={style.empty}>
              <div className={style.emptyIcon}>🧠</div>
              <p className={style.emptyText}>请先在顶部选择或创建一个集合</p>
              <p className={style.emptyHint}>
                知识库基于 text-embedding-3-small 嵌入，使用 Qdrant 进行语义检索
              </p>
            </div>
          ) : (
            <Tabs
              defaultActiveKey="search"
              className={style.tabs}
              items={[
                {
                  key: 'search',
                  label: '🔍 语义搜索',
                  children: (
                    <div className={style.searchTab}>
                      {/* 搜索输入区 */}
                      <div className={style.searchBox}>
                        <TextArea
                          ref={searchInputRef}
                          className={style.searchInput}
                          autoSize={{ minRows: 2, maxRows: 5 }}
                          placeholder={`输入自然语言查询，按 Enter 搜索（Shift+Enter 换行）\n例如：怎么做语义搜索？`}
                          value={query}
                          onChange={(e) => setQuery(e.target.value)}
                          onKeyDown={handleKeyDown}
                        />
                        <div className={style.searchParams}>
                          <div className={style.paramItem}>
                            <span className={style.paramLabel}>返回条数</span>
                            <InputNumber
                              min={1}
                              max={20}
                              value={searchLimit}
                              onChange={(v) => setSearchLimit(v ?? 5)}
                              size="small"
                              style={{ width: 64 }}
                            />
                          </div>
                          <div className={style.paramItem}>
                            <span className={style.paramLabel}>
                              最低分数&nbsp;
                              <strong>{(scoreThreshold * 100).toFixed(0)}%</strong>
                            </span>
                            <Slider
                              min={0}
                              max={1}
                              step={0.05}
                              value={scoreThreshold}
                              onChange={(v) => setScoreThreshold(v)}
                              style={{ width: 120 }}
                            />
                          </div>
                          <Button
                            type="primary"
                            loading={searching}
                            onClick={handleSearch}
                            disabled={!query.trim()}
                            className={style.searchBtn}
                          >
                            {searching ? '搜索中…' : '搜索'}
                          </Button>
                        </div>
                      </div>

                      {/* 搜索状态 */}
                      {searching && (
                        <div className={style.searchingTip}>正在生成查询向量并检索…</div>
                      )}

                      {searched && !searching && searchResults.length === 0 && (
                        <div className={style.noResult}>
                          未找到相似度高于 {(scoreThreshold * 100).toFixed(0)}% 的内容，可尝试降低最低分数
                        </div>
                      )}

                      {searched && !searching && searchResults.length > 0 && (
                        <div className={style.lastResultBar}>
                          <span className={style.lastResultText}>
                            上次搜索找到 <strong>{searchResults.length}</strong> 条相关内容
                          </span>
                          <Button
                            type="primary"
                            size="small"
                            onClick={() => setResultModalOpen(true)}
                            className={style.viewResultBtn}
                          >
                            查看结果
                          </Button>
                        </div>
                      )}

                      {!searched && !searching && (
                        <div className={style.searchPlaceholder}>
                          <span className={style.searchPlaceholderIcon}>🔍</span>
                          <p>在上方输入任意自然语言问题，按 <kbd>Enter</kbd> 即可搜索</p>
                          <p className={style.searchPlaceholderHint}>
                            当前集合：<strong>{selectedCollection}</strong>，共 {points.length} 条数据
                          </p>
                        </div>
                      )}
                    </div>
                  ),
                },
                {
                  key: 'data',
                  label: `📋 数据列表（${points.length}）`,
                  children: (
                    <div className={style.dataTab}>
                      {selectedIds.length > 0 && (
                        <div className={style.batchBar}>
                          已选 {selectedIds.length} 条
                          <Popconfirm
                            title={`确定删除选中的 ${selectedIds.length} 条？`}
                            onConfirm={handleDeleteSelected}
                            okText="删除"
                            cancelText="取消"
                            okButtonProps={{ danger: true }}
                          >
                            <Button size="small" danger style={{ marginLeft: 8 }}>
                              批量删除
                            </Button>
                          </Popconfirm>
                        </div>
                      )}
                      <Table
                        rowKey="id"
                        dataSource={points}
                        columns={pointsColumns}
                        loading={pointsLoading}
                        pagination={false}
                        scroll={{ y: 'calc(100vh - 320px)' }}
                        size="small"
                        rowSelection={{
                          selectedRowKeys: selectedIds,
                          onChange: (keys) => setSelectedIds(keys as Array<string | number>),
                        }}
                        locale={{ emptyText: '暂无数据，请先在左侧添加文本' }}
                      />
                      {hasMore && (
                        <div className={style.loadMore}>
                          <Button onClick={() => fetchPoints(selectedCollection, false)} loading={pointsLoading}>
                            加载更多
                          </Button>
                        </div>
                      )}
                    </div>
                  ),
                },
              ]}
            />
          )}
        </div>
      </div>
      {/* 搜索结果弹窗 */}
      <Modal
        title={
          <div className={style.modalTitle}>
            <span>语义搜索结果</span>
            <span className={style.modalQuery}>「{query}」</span>
            <Tag color="green">{searchResults.length} 条</Tag>
          </div>
        }
        open={resultModalOpen}
        onCancel={() => setResultModalOpen(false)}
        footer={
          <Button onClick={() => setResultModalOpen(false)}>关闭</Button>
        }
        width={680}
        styles={{ body: { padding: '16px 24px', maxHeight: '70vh', overflowY: 'auto' } }}
      >
        <div className={style.modalResultList}>
          {searchResults.map((r, i) => (
            <div key={i} className={style.modalResultItem}>
              <div className={style.modalResultTop}>
                <span className={style.resultRank}>#{i + 1}</span>
                <span
                  className={style.resultScore}
                  style={{ color: getScoreColor(r.score), borderColor: getScoreColor(r.score) }}
                >
                  {(r.score * 100).toFixed(1)}%
                </span>
                {Object.entries(r.metadata)
                  .filter(([k]) => k !== '_createdAt')
                  .map(([k, v]) => (
                    <Tag key={k} style={{ fontSize: 11 }}>
                      {k}:{' '}
                      {Array.isArray(v) ? (v as string[]).join('、') : String(v)}
                    </Tag>
                  ))}
              </div>
              <p className={style.modalResultText}>{r.text}</p>
              {r.metadata._createdAt && (
                <div className={style.modalResultTime}>
                  {new Date(r.metadata._createdAt as string).toLocaleString('zh-CN')}
                </div>
              )}
            </div>
          ))}
        </div>
      </Modal>
    </div>
  )
}

export default memo(KnowledgeBase)
