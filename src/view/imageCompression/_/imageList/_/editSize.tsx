import { Checkbox, InputNumber, Space } from 'antd'
import { FC, memo } from 'react'
import FormPro from '@ht/components-form-pro-6'
import PicaImage from './picaImage'
const { FormItem } = FormPro

/*
40*80  1/2
x * 40
*/
// 计算长宽比
const calculateAspectRatio = (item) => {
  const { record, value, type } = item
  const { width, height } = record
  if (type === 'editWidth') {
    const ratio = height / width // 长宽比
    const newHeight = Math.round(value * ratio)
    return { editWidth: value, editHeight: newHeight }
  } else if (type === 'editHeight') {
    const ratio = width / height // 长宽比
    const newWidth = Math.round(value * ratio)
    return { editWidth: newWidth, editHeight: value }
  }
}
const EditSize: FC<any> = (props) => {
  const { index, form, listName } = props
  return (
    <div>
      <div className="margin-bottom-8">
        <FormItem
          style={{ margin: ' 0' }}
          name={[index, 'isFixedRatio']}
          label="是否固定比例"
          valuePropName="checked"
          component={() => (
            <Checkbox
              onChange={(value) => {
                if (value) {
                  const record = form.getFieldValue(listName)
                  const { editWidth } = record
                  const data = calculateAspectRatio({
                    record,
                    value: editWidth,
                    type: 'editWidth',
                  })
                  form.setFieldValue(listName, { ...record, ...data })
                }
              }}
            />
          )}
        />
      </div>
      <div className="margin-bottom-8">
        <Space>
          <FormItem
            label="修改尺寸"
            style={{ margin: 0 }}
            name={[index, 'editWidth']}
            component={() => (
              <InputNumber
                onChange={(value) => {
                  const record = form.getFieldValue(listName)
                  const { isFixedRatio } = record
                  if (isFixedRatio) {
                    const data = calculateAspectRatio({
                      record,
                      value,
                      type: 'editWidth',
                    })
                    form.setFieldValue(listName, { ...record, ...data })
                  }
                }}
              />
            )}
          />
          <span>x</span>
          <FormItem
            style={{ margin: 0 }}
            name={[index, 'editHeight']}
            component={() => (
              <InputNumber
                onChange={(value) => {
                  const record = form.getFieldValue(listName)
                  const { isFixedRatio } = record
                  if (isFixedRatio) {
                    const data = calculateAspectRatio({
                      record,
                      value,
                      type: 'editHeight',
                    })
                    form.setFieldValue(listName, { ...record, ...data })
                  }
                }}
              />
            )}
          />
        </Space>
      </div>
      <div>
        <PicaImage picaName="picaImage" {...props} />
      </div>
    </div>
  )
}
export default memo(EditSize)
