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
  ],
}
