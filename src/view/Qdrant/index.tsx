import {
  Button,
  Form,
  Input,
  InputNumber,
  Modal,
  Popconfirm,
  Select,
  Table,
  Tag,
  Tooltip,
  message,
} from 'antd'
import JsonViewer from '@/view/Agent/json-viewer/JsonViewer'
import { memo, useCallback, useEffect, useState } from 'react'

import { API } from '@/shared/api'
import style from './index.module.less'

const BASE = API.qdrantBase

interface CollectionInfo {
  name: string
  status?: string
  vectors_count?: number
  points_count?: number
}

interface ScrollPoint {
  id: string | number
  payload?: Record<string, unknown>
}

const distanceOptions = [
  { value: 'Cosine', label: 'Cosine（余弦，推荐文本）' },
  { value: 'Euclid', label: 'Euclid（欧氏距离）' },
  { value: 'Dot', label: 'Dot（点积）' },
  { value: 'Manhattan', label: 'Manhattan（曼哈顿）' },
]

const Qdrant = () => {
  const [collections, setCollections] = useState<CollectionInfo[]>([])
  const [loading, setLoading] = useState(false)
  const [createOpen, setCreateOpen] = useState(false)
  const [createForm] = Form.useForm()
  const [creating, setCreating] = useState(false)

  const [pointsModal, setPointsModal] = useState<{ open: boolean; name: string }>({
    open: false,
    name: '',
  })
  const [points, setPoints] = useState<ScrollPoint[]>([])
  const [pointsLoading, setPointsLoading] = useState(false)
  const [nextOffset, setNextOffset] = useState<string | number | undefined>(undefined)
  const [hasMore, setHasMore] = useState(false)

  const fetchCollections = useCallback(async () => {
    setLoading(true)
    try {
      const res = await fetch(`${BASE}/qdrant/collections`)
      if (!res.ok) throw new Error('获取集合失败')
      const data: CollectionInfo[] = await res.json()
      const detailed = await Promise.all(
        data.map(async (col) => {
          try {
            const r = await fetch(`${BASE}/qdrant/collections/${col.name}`)
            const info = await r.json()
            return {
              name: col.name,
              status: info.status,
              vectors_count: info.vectors_count,
              points_count: info.points_count,
            } as CollectionInfo
          } catch {
            return col
          }
        }),
      )
      setCollections(detailed)
    } catch (e: unknown) {
      message.error(e instanceof Error ? e.message : '未知错误')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchCollections()
  }, [fetchCollections])

  const handleCreate = async () => {
    const values = await createForm.validateFields()
    setCreating(true)
    try {
      const res = await fetch(`${BASE}/qdrant/collections`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(values),
      })
      if (!res.ok) {
        const err = await res.json()
        throw new Error(err.error ?? '创建失败')
      }
      message.success(`集合「${values.name}」创建成功`)
      setCreateOpen(false)
      createForm.resetFields()
      fetchCollections()
    } catch (e: unknown) {
      message.error(e instanceof Error ? e.message : '创建失败')
    } finally {
      setCreating(false)
    }
  }

  const handleDelete = async (name: string) => {
    try {
      await fetch(`${BASE}/qdrant/collections/${name}`, { method: 'DELETE' })
      message.success(`已删除集合「${name}」`)
      fetchCollections()
    } catch {
      message.error('删除失败')
    }
  }

  const openPoints = async (name: string) => {
    setPointsModal({ open: true, name })
    setPoints([])
    setNextOffset(undefined)
    setHasMore(false)
    setPointsLoading(true)
    try {
      const res = await fetch(`${BASE}/qdrant/collections/${name}/points/scroll`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ limit: 20 }),
      })
      const data = await res.json()
      setPoints(data.points ?? [])
      setNextOffset(data.next_page_offset ?? undefined)
      setHasMore(data.next_page_offset != null)
    } catch {
      message.error('获取数据点失败')
    } finally {
      setPointsLoading(false)
    }
  }

  const loadMorePoints = async () => {
    setPointsLoading(true)
    try {
      const res = await fetch(
        `${BASE}/qdrant/collections/${pointsModal.name}/points/scroll`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ limit: 20, offset: nextOffset }),
        },
      )
      const data = await res.json()
      setPoints((prev) => [...prev, ...(data.points ?? [])])
      setNextOffset(data.next_page_offset ?? undefined)
      setHasMore(data.next_page_offset != null)
    } catch {
      message.error('加载更多失败')
    } finally {
      setPointsLoading(false)
    }
  }

  const collectionColumns = [
    {
      title: '集合名称',
      dataIndex: 'name',
      key: 'name',
      render: (name: string) => <span className={style.colName}>{name}</span>,
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      render: (s: string) =>
        s ? <Tag color={s === 'green' ? 'success' : 'default'}>{s}</Tag> : '—',
    },
    {
      title: '向量数',
      dataIndex: 'vectors_count',
      key: 'vectors_count',
      render: (v: number) => (v != null ? v.toLocaleString() : '—'),
    },
    {
      title: '数据点数',
      dataIndex: 'points_count',
      key: 'points_count',
      render: (v: number) => (v != null ? v.toLocaleString() : '—'),
    },
    {
      title: '操作',
      key: 'action',
      render: (_: unknown, record: CollectionInfo) => (
        <div className={style.actionBtns}>
          <Button size="small" onClick={() => openPoints(record.name)}>
            查看数据
          </Button>
          <Popconfirm
            title={`确定删除集合「${record.name}」？此操作不可恢复`}
            onConfirm={() => handleDelete(record.name)}
            okText="删除"
            cancelText="取消"
            okButtonProps={{ danger: true }}
          >
            <Button size="small" danger>
              删除
            </Button>
          </Popconfirm>
        </div>
      ),
    },
  ]

  const pointColumns = [
    {
      title: 'ID',
      dataIndex: 'id',
      key: 'id',
      width: 120,
      render: (id: string | number) => {
        const full = String(id)
        const short = full.length > 12 ? `${full.slice(0, 8)}…` : full
        return (
          <Tooltip title={full}>
            <span className={style.pointId}>{short}</span>
          </Tooltip>
        )
      },
    },
    {
      title: '文本内容',
      key: 'text',
      width: 320,
      render: (_: unknown, record: ScrollPoint) => {
        const text = record.payload?.text as string | undefined
        return text ? <span className={style.payloadText}>{text}</span> : <span className={style.emptyCell}>—</span>
      },
    },
    {
      title: '元数据',
      key: 'meta',
      render: (_: unknown, record: ScrollPoint) => {
        if (!record.payload) return '—'
        const entries = Object.entries(record.payload).filter(
          ([k]) => k !== 'text' && k !== '_createdAt',
        )
        if (entries.length === 0) return <span className={style.emptyCell}>—</span>
        return (
          <div className={style.metaCell}>
            {entries.map(([k, v]) => (
              <div key={k} className={style.metaRow}>
                <span className={style.metaKey}>{k}:</span>
                <span className={style.metaVal}>
                  {Array.isArray(v)
                    ? v.map((item) => (
                        <Tag key={String(item)} style={{ margin: '1px 2px' }}>
                          {String(item)}
                        </Tag>
                      ))
                    : String(v)}
                </span>
              </div>
            ))}
          </div>
        )
      },
    },
    {
      title: '写入时间',
      key: 'createdAt',
      width: 150,
      render: (_: unknown, record: ScrollPoint) => {
        const t = record.payload?._createdAt as string | undefined
        if (!t) return <span className={style.emptyCell}>—</span>
        const d = new Date(t)
        return (
          <div className={style.timeCell}>
            <div>{d.toLocaleDateString('zh-CN')}</div>
            <div className={style.timeSmall}>{d.toLocaleTimeString('zh-CN')}</div>
          </div>
        )
      },
    },
  ]

  return (
    <div className={style.page}>
      <div className={style.header}>
        <div className={style.headerLeft}>
          <span className={style.headerTitle}>Qdrant 向量数据库</span>
          <Tag color="purple">Collections</Tag>
        </div>
        <div className={style.headerActions}>
          <Button onClick={fetchCollections} loading={loading}>
            刷新
          </Button>
          <Button type="primary" onClick={() => setCreateOpen(true)}>
            + 新建集合
          </Button>
        </div>
      </div>

      <div className={style.body}>
        <Table
          rowKey="name"
          dataSource={collections}
          columns={collectionColumns}
          loading={loading}
          pagination={false}
          locale={{ emptyText: '暂无集合，点击「新建集合」创建' }}
        />
      </div>

      {/* 新建集合弹窗 */}
      <Modal
        title="新建向量集合"
        open={createOpen}
        onOk={handleCreate}
        onCancel={() => {
          setCreateOpen(false)
          createForm.resetFields()
        }}
        confirmLoading={creating}
        okText="创建"
        cancelText="取消"
      >
        <Form form={createForm} layout="vertical" initialValues={{ size: 1536, distance: 'Cosine' }}>
          <Form.Item
            label="集合名称"
            name="name"
            rules={[
              { required: true, message: '请输入集合名称' },
              { pattern: /^[a-zA-Z0-9_-]+$/, message: '只允许英文、数字、下划线和连字符' },
            ]}
          >
            <Input placeholder="my_collection" />
          </Form.Item>
          <Form.Item
            label="向量维度"
            name="size"
            rules={[{ required: true, message: '请输入向量维度' }]}
          >
            <InputNumber min={1} max={65535} style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item label="距离度量" name="distance">
            <Select options={distanceOptions} />
          </Form.Item>
        </Form>
      </Modal>

      {/* 数据点查看弹窗 */}
      <Modal
        title={
          <span>
            数据点 —&nbsp;
            <span className={style.modalColName}>{pointsModal.name}</span>
            <span className={style.modalCount}>（已加载 {points.length} 条）</span>
          </span>
        }
        open={pointsModal.open}
        onCancel={() => setPointsModal({ open: false, name: '' })}
        footer={null}
        width={960}
        styles={{ body: { padding: '12px 0 0' } }}
      >
        <Table
          rowKey="id"
          dataSource={points}
          columns={pointColumns}
          loading={pointsLoading}
          pagination={false}
          scroll={{ y: 480 }}
          size="small"
          locale={{ emptyText: '该集合暂无数据点' }}
          expandable={{
            expandedRowRender: (record: ScrollPoint) => (
              <div className={style.jsonExpand}>
                <div className={style.jsonExpandLabel}>完整 Payload JSON</div>
                <JsonViewer data={record.payload ?? {}} collapsed={false} />
              </div>
            ),
            rowExpandable: (record: ScrollPoint) => !!record.payload,
          }}
        />
        {hasMore && (
          <div className={style.loadMore}>
            <Button onClick={loadMorePoints} loading={pointsLoading}>
              加载更多
            </Button>
          </div>
        )}
      </Modal>
    </div>
  )
}

export default memo(Qdrant)
