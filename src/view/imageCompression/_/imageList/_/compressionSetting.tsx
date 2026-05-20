import { Button } from '@ht/components-antd-6'
import { FC, memo, useState } from 'react'
import { drawerFormMethod } from './drawerForm'
import { defaultFormValue, formColumns } from './imageCompression'
import { deepClone, isTrue, objectFilterEmpty } from '@ht/utils-scm-tool'
import { FormInstance, Space } from 'antd'
import imageCompression from 'browser-image-compression'
import { compressBlobUrl, parseImageBlob } from '@/view/imageCompression/utils/getImageData'

const CompressionSetting: FC<{ form: FormInstance; imageCompressionName: string }> = (props) => {
  const [progress, setProgress] = useState<any>('')
  const settingCLick = async () => {
    const { form, imageCompressionName } = props
    const { formValue } = await drawerFormMethod({
      drawerConfig: {
        title: '通用配置默认',
      },
      formProConfig: {
        col: { span: 24 },
        layout: 'vertical',
        defaultFormValue: defaultFormValue,
        columns: formColumns,
      },
    })
    let data = deepClone(form.getFieldValue('imageDataList')).map((mapItem) => {
      return {
        ...mapItem,
        [`${imageCompressionName}Config`]: formValue,
      }
    })
    form.setFieldValue('imageDataList', data)
  }
  const compressClick = async () => {
    const { form, imageCompressionName } = props
    const listSource = deepClone(form.getFieldValue('imageDataList'))
    for (const item of listSource) {
      const { url } = item
      if (item[imageCompressionName]?.url) {
        URL.revokeObjectURL(item[imageCompressionName]?.url)
      }
      const blob = await compressBlobUrl(url)
      let configData = item[`${imageCompressionName}Config`] || defaultFormValue
      configData = objectFilterEmpty(configData)
      const result = await imageCompression(blob, {
        ...configData,
        onProgress: (progress) => {
          setProgress(progress)
        },
      })
      const imageCompressReturn = await parseImageBlob(result)
      item[imageCompressionName] = imageCompressReturn
    }
    form.setFieldValue('imageDataList', listSource)
  }
  return (
    <Space>
      压缩配置
      <Button type="link" onClick={settingCLick}>
        设置
      </Button>
      <Button type="link" onClick={compressClick}>
        压缩
      </Button>
      <div data-if={isTrue(progress)}>进度: {progress}</div>
    </Space>
  )
}
export default memo(CompressionSetting)
