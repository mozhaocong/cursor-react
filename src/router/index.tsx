import Index from '@/view/index'
// import ImageCompression from '@/view/imageCompression'
// import PdfCompression from '@/view/pdfCompression'
import React, { lazy, Suspense } from 'react'
const ImageCompression = lazy(() => import('@/view/imageCompression'))
const PdfCompression = lazy(() => import('@/view/pdfCompression'))
const NodeOperate = lazy(() => import('@/view/NodeOperate'))
const OpenAi = lazy(() => import('@/view/OpenAi'))
const Agent = lazy(() => import('@/view/Agent'))
const MultiAgent = lazy(() => import('@/view/MultiAgent'))
const LangGraph = lazy(() => import('@/view/LangGraph'))
const Embedding = lazy(() => import('@/view/Embedding'))
const Qdrant = lazy(() => import('@/view/Qdrant'))
const KnowledgeBase = lazy(() => import('@/view/KnowledgeBase'))
const RagGraph = lazy(() => import('@/view/RagGraph'))
const ImageGraph = lazy(() => import('@/view/ImageGraph'))
export default {
  children: [
    { path: '/', element: <Index />, name: 'Index', title: '首页' },
    {
      path: '/imageCompression',
      element: (
        <Suspense fallback={<div>Loading...</div>}>
          <ImageCompression />
        </Suspense>
      ),
      name: 'ImageCompression',
      title: '图片压缩',
    },
    {
      path: '/pdfProcessing',
      element: (
        <Suspense fallback={<div>Loading...</div>}>
          <PdfCompression />
        </Suspense>
      ),
      name: 'pdfProcessing',
      title: 'PDF文件处理',
    },
    {
      path: '/NodeOperate',
      element: (
        <Suspense fallback={<div>Loading...</div>}>
          <NodeOperate />
        </Suspense>
      ),
      name: 'nodeOperate',
      title: 'node操作',
    },
    {
      path: '/OpenAi',
      element: (
        <Suspense fallback={<div>Loading...</div>}>
          <OpenAi />
        </Suspense>
      ),
      name: 'OpenAi',
      title: 'OpenAi',
    },
    {
      path: '/agent',
      element: (
        <Suspense fallback={<div>Loading...</div>}>
          <Agent />
        </Suspense>
      ),
      name: 'Agent',
      title: 'AI Agent',
    },
    {
      path: '/multi-agent',
      element: (
        <Suspense fallback={<div>Loading...</div>}>
          <MultiAgent />
        </Suspense>
      ),
      name: 'MultiAgent',
      title: 'Multi-Agent',
    },
    {
      path: '/lang-graph',
      element: (
        <Suspense fallback={<div>Loading...</div>}>
          <LangGraph />
        </Suspense>
      ),
      name: 'LangGraph',
      title: 'LangGraph',
    },
    {
      path: '/embedding',
      element: (
        <Suspense fallback={<div>Loading...</div>}>
          <Embedding />
        </Suspense>
      ),
      name: 'Embedding',
      title: '文本向量化',
    },
    {
      path: '/qdrant',
      element: (
        <Suspense fallback={<div>Loading...</div>}>
          <Qdrant />
        </Suspense>
      ),
      name: 'Qdrant',
      title: 'Qdrant 向量库',
    },
    {
      path: '/knowledge-base',
      element: (
        <Suspense fallback={<div>Loading...</div>}>
          <KnowledgeBase />
        </Suspense>
      ),
      name: 'KnowledgeBase',
      title: '智能知识库',
    },
    {
      path: '/rag-graph',
      element: (
        <Suspense fallback={<div>Loading...</div>}>
          <RagGraph />
        </Suspense>
      ),
      name: 'RagGraph',
      title: 'RAG Graph',
    },
    {
      path: '/image-graph',
      element: (
        <Suspense fallback={<div>Loading...</div>}>
          <ImageGraph />
        </Suspense>
      ),
      name: 'ImageGraph',
      title: '图片生成图',
    },
  ],
}
