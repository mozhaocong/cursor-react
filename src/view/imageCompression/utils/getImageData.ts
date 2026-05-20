export type ImageDataType = {
  width: number
  height: number
  url: string
  name?: string
  size: number
  type: string
}
export const getImageData = (file: File): Promise<ImageDataType> => {
  return new Promise((resolve, reject) => {
    const { name, size, type } = file
    const url = URL.createObjectURL(file) // 生成临时 URL
    const img = new Image()
    img.src = url
    img.onload = () => {
      resolve({ width: img.width, height: img.height, url, name, size, type })
      // 不要立即 revoke URL，否则 img 可能无法渲染
      // 可以在不再需要预览时再调用 URL.revokeObjectURL(url)
    }
    img.onerror = (err) => reject(err)
  })
}

export const parseImageBlob = (blob): Promise<ImageDataType> => {
  return new Promise((resolve) => {
    const imgURL = URL.createObjectURL(blob)
    const img = new Image()
    img.onload = () => {
      resolve({
        url: imgURL,
        width: img.width,
        height: img.height,
        size: blob.size, // Bytes
        type: blob.type,
      })
    }
    img.src = imgURL
  })
}

export const compressBlobUrl = async (blobUrl): Promise<any> => {
  const blob = await fetch(blobUrl).then((res) => res.blob())
  return blob
}
