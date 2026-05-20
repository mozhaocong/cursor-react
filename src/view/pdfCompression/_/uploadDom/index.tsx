import React, { useMemo } from 'react'
import { InboxOutlined } from '@ant-design/icons'
import type { UploadProps } from 'antd'
import { Upload } from 'antd'

const { Dragger } = Upload

type AppProps = {
  onBeforeUpload: (imageData: any) => void
}
const App: React.FC<AppProps> = ({ onBeforeUpload }) => {
  const props: UploadProps = useMemo(() => {
    return {
      fileList: [],
      name: 'file',
      multiple: true,
      accept: '.pdf',
      beforeUpload: async (file) => {
        onBeforeUpload(file)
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
        <p className="ant-upload-text">上传PDF文件，可同时上传多个PDF文件</p>
      </Dragger>
    </div>
  )
}

export default App
