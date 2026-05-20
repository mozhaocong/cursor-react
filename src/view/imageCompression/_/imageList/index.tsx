import FormPro from '@ht/components-form-pro-6'
import { useRowSelection } from '@ht/utils-project-tools'
import { Button, message } from 'antd'
import { saveAs } from 'file-saver'
import JSZip from 'jszip'
import { FC, forwardRef, useEffect, useImperativeHandle } from 'react'

import { compressBlobUrl } from '../../utils/getImageData'
import CompressionSetting from './_/compressionSetting'
import EditSize from './_/editSize'
import ImageCompressionDom from './_/imageCompression'
import ImageDataShow from './_/imageDataShow'
import OperationButton from './_/operationButton'
import style from './index.module.less'
import { isTrue } from '@ht/utils-scm-tool'
type ImageDataType = {
  width: number
  height: number
  url: string
  name: string
  size: number
  type: string
}
const { ShowText, useFormProps, FormTable, FormItem } = FormPro
type ImageListProps = {
  ref: any
}
const rowKey = 'url'

const ImageList: FC<ImageListProps> = forwardRef((props, ref) => {
  const formData = useFormProps()
  const { form } = formData

  useImperativeHandle(ref, () => {
    return {
      form,
    }
  })
  const { rowSelection, selectedRowKeys } = useRowSelection({
    rowKey: rowKey,
  })

  const downloadClick = async () => {
    const formValue = form.getFieldsValue(true)
    const { imageDataList } = formValue
    const selectedImageDataList = imageDataList.filter((item) => selectedRowKeys.includes(item.url))
    if (!isTrue(selectedImageDataList)) {
      void message.error('没有压缩后要下载的图片')
      return
    }
    const zip = new JSZip()
    for (const item of selectedImageDataList) {
      const { name, url, imageCompression, picaImage } = item
      let urlData = url
      if (imageCompression.url) {
        urlData = imageCompression.url
      } else if (picaImage.url) {
        urlData = picaImage.url
      }
      const blob = await compressBlobUrl(urlData)
      zip.file(name, blob)
    }
    const zipBlob = await zip.generateAsync({ type: 'blob' })
    saveAs(zipBlob, '图片压缩')
  }
  return (
    <div>
      <FormTable
        className="margin-bottom"
        size="small"
        listProps={{ name: 'imageDataList' }}
        {...formData}
        tableProps={{
          rowKey: rowKey,
          scroll: { x: 'max-content' },
          sticky: true,
          rowSelection,
        }}
        columns={[
          {
            title: '操作',
            dataIndex: 'operation',
            width: 100,
            fixed: 'left',
            formRender: (item) => {
              return <OperationButton {...item} />
            },
          },
          {
            title: '原始数据',
            dataIndex: 'name',
            width: 250,
            render: (value, record) => {
              return <ImageDataShow value={record} />
            },
          },
          {
            title: '修改尺寸',
            dataIndex: 'size',
            width: 350,
            formRender: (item) => {
              return <EditSize {...item} />
            },
          },
          {
            title: '修改后图',
            dataIndex: 'picaImage',
            width: 250,
            formItemConfig: {
              style: { margin: 0 },
            },
            component: () => <ImageDataShow />,
          },
          {
            title: <CompressionSetting form={form} imageCompressionName="imageCompression" />,
            dataIndex: 'a',
            width: 270,
            formRender: (item) => {
              return <ImageCompressionDom {...item} imageCompressionName="imageCompression" />
            },
          },
          {
            title: '压缩后图',
            width: 250,
            dataIndex: 'imageCompression',
            formItemConfig: {
              style: { margin: 0 },
            },
            component: () => <ImageDataShow />,
          },
        ]}
      />
      <div className={style.buttonView}>
        <Button disabled={!isTrue(selectedRowKeys)} onClick={downloadClick} type="primary">
          下载
        </Button>
      </div>
    </div>
  )
})

export default ImageList
