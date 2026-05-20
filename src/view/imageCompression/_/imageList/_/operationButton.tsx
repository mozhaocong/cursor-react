import { TableItemFun } from '@ht/components-form-pro-6'
import { Button } from 'antd'
import { FC, memo } from 'react'

const OperationButton: FC<TableItemFun> = (props) => {
  const { operation, record, listName, form, index } = props
  return (
    <Button
      danger
      onClick={() => {
        const imageDataList = form.getFieldValue(listName) || {}

        const { url, imageCompression, picaImage } = imageDataList
        if (url) {
          URL.revokeObjectURL(url)
        }
        if (imageCompression?.url) {
          URL.revokeObjectURL(imageCompression.url)
        }
        if (picaImage?.url) {
          URL.revokeObjectURL(picaImage.url)
        }
        operation.remove(index)
      }}
    >
      删除
    </Button>
  )
}

export default memo(OperationButton)
