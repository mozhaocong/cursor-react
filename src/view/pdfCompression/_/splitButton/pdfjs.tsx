import { saveAs } from 'file-saver'
import JSZip from 'jszip'
import { last } from 'lodash'
import { PDFDocument } from 'pdf-lib'
import * as pdfJs from 'pdfjs-dist'
pdfJs.GlobalWorkerOptions.workerSrc = new URL(
  'pdfjs-dist/build/pdf.worker.mjs',
  // @ts-ignore
  import.meta.url
).toString()

function sanitizeFileName(fileName) {
  if (!fileName) return 'file'

  // 1️⃣ 去掉最后一个点及后缀
  let name = fileName.replace(/\.[^./]+$/, '')

  // 2️⃣ 去掉文件名中不允许的字符 (Windows/macOS)
  name = name.replace(/["*/:<>?\\|]/g, '')

  // 3️⃣ 去掉多余空格
  name = name.trim().replace(/\s+/g, '_')

  // 4️⃣ 如果文件名为空，使用默认名
  if (!name) name = 'file'

  return name
}

export const pdfToPdfConverter = async (props: {
  originFileObj: any
  onProgress?: (item: any) => void
}) => {
  const { originFileObj, onProgress } = props
  if (!originFileObj) return
  const { name } = originFileObj
  const fileName = sanitizeFileName(name)
  const zip = new JSZip()
  const arrayBuffer2 = await originFileObj?.arrayBuffer()
  const pdfLibDoc = await PDFDocument.load(arrayBuffer2)
  const total = pdfLibDoc.getPageCount()
  for (let i = 0; i < total; i++) {
    const newPdf = await PDFDocument.create()
    const [copiedPage] = await newPdf.copyPages(pdfLibDoc, [i])
    newPdf.addPage(copiedPage)
    const newPdfBytes = (await newPdf.save()) as any
    zip.file(`${fileName}-${i + 1}.pdf`, new Blob([newPdfBytes], { type: 'application/pdf' }))
    const percent = Math.round(((i + 1) / total) * 100)
    onProgress?.(percent)
  }
  const zipBlob = await zip.generateAsync({ type: 'blob' })
  saveAs(zipBlob, `${fileName}-拆分`)
}

export const pdfToImageConverter = async (props: {
  originFileObj?: any
  scale?: number
  onProgress?: (item: any) => void
}) => {
  const { originFileObj, scale = 2.5, onProgress } = props
  if (!originFileObj) return
  const { name } = originFileObj
  const fileName = sanitizeFileName(name)
  const arrayBuffer1 = await originFileObj.arrayBuffer()
  const pdf = await pdfJs.getDocument({ data: arrayBuffer1 }).promise
  const { numPages = 0 } = pdf
  const zip = new JSZip()
  for (let i = 0; i < numPages; i++) {
    const page = await pdf.getPage(i + 1)
    // 获取页面的尺寸
    const viewport = page.getViewport({ scale })
    // 设置Canvas的大小
    const canvas = document.createElement('canvas')
    const context = canvas.getContext('2d')
    canvas.width = viewport.width
    canvas.height = viewport.height
    // 将PDF页面绘制到Canvas上
    const renderContext: any = {
      canvasContext: context,
      viewport,
    }
    await page.render(renderContext).promise
    // 🔥 正确：toBlob
    const blob: Blob = await new Promise((resolve) =>
      canvas.toBlob(
        (b) => resolve(b!),
        'image/jpeg',
        0.9 // 质量 0~1
      )
    )
    zip.file(`${fileName}-${i + 1}.jpeg`, blob)
    const percent = Math.round(((i + 1) / numPages) * 100)
    onProgress?.(percent)
    // 将Canvas转换为图片数据URL
  }
  const zipBlob = await zip.generateAsync({ type: 'blob' })
  saveAs(zipBlob, `${fileName}-拆分`)
}
