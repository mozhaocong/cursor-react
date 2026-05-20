import React, { useMemo } from 'react'
import { InboxOutlined } from '@ant-design/icons'
import type { UploadProps } from 'antd'
import { Upload } from 'antd'
import { getImageData, ImageDataType } from '../../utils/getImageData'

const { Dragger } = Upload

type AppProps = {
  onBeforeUpload: (imageData: ImageDataType) => void
}
const App: React.FC<AppProps> = ({ onBeforeUpload }) => {
  const props: UploadProps = useMemo(() => {
    return {
      fileList: [],
      name: 'file',
      multiple: true,
      accept: 'image/*',
      beforeUpload: async (file) => {
        const imageData = await getImageData(file)
        onBeforeUpload(imageData)
        return false
      },
    }
  }, [onBeforeUpload])
  return (
    <div className="margin-bottom">
      <Dragger {...props}>
        <p className="ant-upload-drag-icon">
          <InboxOutlined />
        </p>
        <p className="ant-upload-text">上传图片，可同时上传多张图片</p>
      </Dragger>
    </div>
  )
}

export default App
