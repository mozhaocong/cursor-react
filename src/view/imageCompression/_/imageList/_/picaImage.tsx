import { Button, InputNumber, Space } from '@ht/components-antd-6'
import { FC, memo, useMemo } from 'react'
import pica from 'pica'
import FormPro, { FormProType } from '@ht/components-form-pro-6'
import { parseImageBlob } from '@/view/imageCompression/utils/getImageData'
import { drawerFormMethod } from './drawerForm'
import SettingShow from './settingShow'
import { isTrue } from '@ht/utils-scm-tool'
const { FormItem } = FormPro
const defaultFormValue = {
  quality: 0.7,
}
const PicaImage: FC<any> = (props) => {
  const { index, picaName } = props
  const formColumns = useMemo<FormProType['columns']>(() => {
    return [
      {
        label: '图片质量',
        name: 'quality',
        component: () => <InputNumber style={{ width: '100%' }} min={0} max={1} step={0.1} />,
      },
    ]
  }, [])

  const picaImageCompress = async () => {
    const { form, listName } = props
    const record = form.getFieldValue(listName)
    const { width, height, editHeight, editWidth, url } = record
    // canvas 原图
    const srcCanvas = document.createElement('canvas')
    srcCanvas.width = width
    srcCanvas.height = height

    const ctx = srcCanvas.getContext('2d')
    const img = new Image()
    img.src = url
    await img.decode()
    ctx.drawImage(img, 0, 0)

    // canvas 缩放
    const destCanvas = document.createElement('canvas')
    destCanvas.width = editWidth
    destCanvas.height = editHeight

    // 使用 pica 来高质量缩放
    await pica().resize(srcCanvas, destCanvas)

    // 导出 Blob
    let picaConfig = form.getFieldValue([...listName, `${picaName}Config`]) || {}
    picaConfig = isTrue(picaConfig) ? picaConfig : defaultFormValue
    const { quality = 0.7 } = picaConfig

    const blob = await pica().toBlob(destCanvas, 'image/jpeg', quality)
    const imageData = await parseImageBlob(blob)
    form.setFieldValue([...listName, picaName], imageData)
  }

  const settingCLick = async () => {
    const { form, listName } = props
    const picaConfig = form.getFieldValue([...listName, `${picaName}Config`]) || {}

    const { url } = form.getFieldValue([...listName, picaName]) || {}
    if (url) {
      URL.revokeObjectURL(url)
    }

    const { formValue } = await drawerFormMethod({
      drawerConfig: {
        title: '修改尺寸',
      },
      formProConfig: {
        defaultFormValue: isTrue(picaConfig) ? picaConfig : defaultFormValue,
        col: { style: { width: '100%' } },
        columns: formColumns,
      },
    })
    form.setFieldValue([...listName, `${picaName}Config`], formValue)
  }

  return (
    <Space>
      <Button
        size="small"
        type="link"
        icon={
          <SettingShow
            {...props}
            configName={picaName}
            defaultFormValue={defaultFormValue}
            formColumns={formColumns}
          />
        }
        onClick={settingCLick}
      >
        配置
      </Button>
      <Button size="small" onClick={picaImageCompress} type="primary">
        修改尺寸
      </Button>
    </Space>
  )
}

export default memo(PicaImage)
