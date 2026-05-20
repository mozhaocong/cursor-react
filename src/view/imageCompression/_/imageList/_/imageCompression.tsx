import { Button, Checkbox, InputNumber, Radio, Select, Space } from '@ht/components-antd-6'
import FormPro, { FormProType, TableItemFun } from '@ht/components-form-pro-6'
import { isTrue, objectFilterEmpty } from '@ht/utils-scm-tool'
import imageCompression from 'browser-image-compression'
import { FC, memo, useMemo, useState } from 'react'

import { compressBlobUrl, parseImageBlob } from '@/view/imageCompression/utils/getImageData'

import { drawerFormMethod } from './drawerForm'
import SettingShow from './settingShow'
const { FormItem } = FormPro

export const defaultFormValue = {
  useWebWorker: true,
  preserveExif: false,
  maxIteration: 10,
  initialQuality: 0.8,
  alwaysKeepResolution: true,
}

export const formColumns: FormProType['columns'] = [
  {
    label: '最大尺寸(MB)',
    name: 'maxSizeMB',
    component: () => <InputNumber style={{ width: '100%' }} min={0} />,
  },
  {
    label: '最大长或宽',
    extra:
      '将按比例缩小，直到宽度或高度小于 maxWidthOrHeight的值, 但会自动将尺寸缩小到小于每个浏览器支持的最大 Canvas 尺寸',
    name: 'maxWidthOrHeight',
    component: () => <InputNumber style={{ width: '100%' }} />,
  },
  {
    label: '是否使用多线程',
    valuePropName: 'checked',
    layout: 'horizontal',
    name: 'useWebWorker',
    component: () => <Checkbox />,
  },
  {
    label: '是否保存图片的元数据',
    valuePropName: 'checked',
    layout: 'horizontal',
    name: 'preserveExif',
    component: () => <Checkbox />,
  },
  {
    label: '图像压缩的最大迭代次数',
    extra: '默认值为 10',
    name: 'maxIteration',
    component: () => <InputNumber style={{ width: '100%' }} />,
  },
  {
    label: '文件类型覆盖',
    extra: '默认值当前文件类型',
    name: 'fileType',
    component: () => (
      <Select
        style={{ width: '100%' }}
        options={[
          { label: 'JPEG', value: 'image/jpeg' },
          { label: 'PNG', value: 'image/png' },
        ]}
      />
    ),
  },
  {
    label: '初始图片质量',
    extra: '介于 0 和 1 之间(默认值:0.8)',
    name: 'initialQuality',
    component: () => <InputNumber style={{ width: '100%' }} min={0} max={1} step={0.1} />,
  },
  {
    label: '仅降低质量，始终保持宽度和高度',
    extra: '默认值: true',
    layout: 'horizontal',
    valuePropName: 'checked',
    name: 'alwaysKeepResolution',
    component: () => <Checkbox />,
  },
]

const ImageCompressionDom: FC<TableItemFun & { imageCompressionName: string }> = (props) => {
  const { form, listName, index, imageCompressionName } = props
  const [progress, setProgress] = useState<any>('')

  const settingCLick = async () => {
    const { form, listName } = props
    const imageCompressionConfig =
      form.getFieldValue([...listName, `${imageCompressionName}Config`]) || {}
    const { formValue } = await drawerFormMethod({
      drawerConfig: { title: '压缩配置' },
      formProConfig: {
        col: { span: 24 },
        layout: 'vertical',
        defaultFormValue: isTrue(imageCompressionConfig)
          ? imageCompressionConfig
          : defaultFormValue,
        columns: formColumns,
      },
    })
    form.setFieldValue([...listName, `${imageCompressionName}Config`], formValue)
  }
  const imageCompressionClick = async () => {
    const record = form.getFieldValue(listName)
    const { selectImage, url, picaImage } = record
    const imageUrl = selectImage === 'original' ? url : picaImage.url || url
    const blob = await compressBlobUrl(imageUrl)

    const imageCompressionConfig =
      form.getFieldValue([...listName, `${imageCompressionName}Config`]) || {}
    const { url: imageCompressionNameUrl } =
      form.getFieldValue([...listName, imageCompressionName]) || {}
    if (imageCompressionNameUrl) {
      URL.revokeObjectURL(imageCompressionNameUrl)
    }

    try {
      const result = await new Promise(async (resolve, reject) => {
        let configData = isTrue(imageCompressionConfig) ? imageCompressionConfig : defaultFormValue
        configData = objectFilterEmpty(configData)
        imageCompression(blob, {
          ...configData,
          onProgress: (progress) => {
            setProgress(progress)
          },
        }).then((result) => {
          resolve(result)
        })
      })
      const imageCompress = await parseImageBlob(result)
      form.setFieldValue([...listName, imageCompressionName], imageCompress)
    } catch (err) {
      console.error(err)
    }
  }

  return (
    <div>
      <div className="margin-bottom">
        <FormItem
          label="选择图片"
          style={{ margin: 0 }}
          name={[index, 'selectImage']}
          component={() => (
            <Radio.Group
              options={[
                { label: '原图', value: 'original' },
                { label: '修改后图', value: 'modified' },
              ]}
            />
          )}
        />
      </div>
      <div>
        <Space>
          <Button
            size="small"
            type="link"
            icon={
              <SettingShow
                {...(props as any)}
                configName={imageCompressionName}
                defaultFormValue={defaultFormValue}
                formColumns={formColumns}
              />
            }
            onClick={settingCLick}
          >
            配置
          </Button>
          <Button type="primary" size="small" onClick={imageCompressionClick}>
            压缩图片
          </Button>
          <div data-if={isTrue(progress)}>进度: {progress}</div>
        </Space>
      </div>
    </div>
  )
}
export default memo(ImageCompressionDom)
