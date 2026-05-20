import { FC, memo, useState } from 'react'
import { Button, Radio, Space } from 'antd'
import FormPro from '@ht/components-form-pro-6'
import { pdfToImageConverter, pdfToPdfConverter } from './pdfjs'
import { InputNumber } from '@ht/components-antd-6'
import style from './index.module.less'
const { useFormProps } = FormPro
type SetFileListProps = (item: any[]) => any[]
const SplitButton: FC<{ fileList: any[]; setFileList: (SetFileListProps) => void }> = ({
  fileList,
  setFileList,
}) => {
  const formProps = useFormProps({ splitType: 'image', scale: 2.5 })
  const { form } = formProps
  const [progressData, setProgressData] = useState<any>({})
  const [loading, setLoading] = useState(false)
  const onFinish = async (values: any) => {
    const { splitType, scale } = values
    setLoading(true)

    for (const item of fileList) {
      const { uid } = item
      const onProgress = (percent: any) => {
        setProgressData((progressItem: any) => {
          return {
            ...progressItem,
            [uid]: percent,
          }
        })
      }
      try {
        if (splitType === 'image') {
          await pdfToImageConverter({
            originFileObj: item,
            scale,
            onProgress: onProgress,
          })
        } else if (splitType === 'pdf') {
          await pdfToPdfConverter({ originFileObj: item, onProgress: onProgress })
        }
      } catch (error) {
        console.error('分割失败', error)
      }
    }
    setLoading(false)
  }
  const handleDelete = (uid: string) => {
    setFileList((item: any[]) => {
      return item?.filter?.((item: { uid: string }) => item.uid !== uid) || []
    })
  }
  return (
    <div>
      {fileList.map((item) => {
        const { uid, name } = item
        return (
          <div className={style.fileListDivPadding}>
            <div className={style.fileListDivBlock} key={uid}>
              <div className={style.fileListDivBlockContent}>
                <div>
                  {name}{' '}
                  <Button type="link" danger onClick={() => handleDelete(uid)}>
                    删除
                  </Button>
                </div>
                <div className="margin-left" data-if={progressData[uid]}>
                  进度: {progressData[uid]}%
                </div>
              </div>
            </div>
          </div>
        )
      })}
      <FormPro
        {...formProps}
        onFinish={onFinish}
        columns={[
          {
            label: '拆分转换方式',
            name: 'splitType',
            style: { margin: '0 20px 0 0' },
            extra: '拆分转换方式,图片和PDF两种方式',
            component: () => (
              <Radio.Group
                options={[
                  { label: '图片', value: 'image' },
                  { label: 'PDF', value: 'pdf' },
                ]}
              />
            ),
          },
          {
            label: '图片缩放比',
            name: 'scale',
            extra: '值越大,图片越清晰,但文件越大,默认值2.5',
            style: { margin: '0' },
            rules: [{ required: true, message: '请输入图片缩放比' }],
            dependencies: [['splitType']],
            display: () => {
              return form.getFieldValue('splitType') === 'image'
            },
            component: () => (
              <InputNumber style={{ width: '100%' }} min={0.1} max={10} step={0.1} />
            ),
          },
        ]}
      />
      <div className={style.buttonView}>
        <Button onClick={() => form.submit()} type="primary">
          下载
        </Button>
      </div>
    </div>
  )
}

export default memo(SplitButton)
