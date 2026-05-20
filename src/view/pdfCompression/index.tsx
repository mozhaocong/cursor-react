import { FC, memo, useState } from 'react'

import SplitButton from './_/splitButton'
import UploadDom from './_/uploadDom'

const PdfCompression: FC = () => {
  const [fileList, setFileList] = useState<any[]>([])
  const onBeforeUpload = (file: any) => {
    console.log(file)
    setFileList((item) => {
      return [...item, file]
    })
  }
  return (
    <div>
      <UploadDom onBeforeUpload={onBeforeUpload} />
      <SplitButton fileList={fileList} setFileList={setFileList} />
    </div>
  )
}

export default memo(PdfCompression)
