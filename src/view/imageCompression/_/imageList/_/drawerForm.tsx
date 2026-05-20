import { Button, Drawer, Space, DrawerProps } from 'antd'
import FormPro, { FormProType } from '@ht/components-form-pro-6'
import { Modal } from '@ht/components-antd-6-common'
import { FC, useRef, useState } from 'react'
const { useFormProps } = FormPro
const { createElement } = Modal
type DrawerFormType = {
  drawerConfig: DrawerProps
  formProConfig: FormProType & { defaultFormValue?: any }
}
const DrawerForm: FC<createElementProps & DrawerFormType> = (props) => {
  const { createReject, createResolve, drawerConfig = {}, formProConfig = {} } = props
  const { defaultFormValue = {}, ...formAttrs } = formProConfig
  const formProps = useFormProps(defaultFormValue)
  const { form } = formProps
  const [open, setOpen] = useState<any>(true)
  const closeType = useRef<any>('createReject')
  const formValueData = useRef<any>({})
  const afterOpenChange = (item) => {
    if (!item) {
      setTimeout(() => {
        const type = closeType.current
        if (type === 'createReject') {
          createReject()
        } else if (type === 'createResolve') {
          createResolve(formValueData.current)
        }
      }, 10)
    }
  }
  const onClose = () => {
    setOpen(false)
    closeType.current = 'createReject'
  }
  const onConfirm = () => {
    form.submit()
  }
  const onFinish = (values: any) => {
    const formValue = form.getFieldsValue(true)
    formValueData.current = { values, formValue }
    closeType.current = 'createResolve'
    setOpen(false)
  }
  return (
    <Drawer
      maskClosable={false}
      title="标题"
      afterOpenChange={afterOpenChange}
      open={open}
      onClose={onClose}
      extra={
        <Space>
          <Button onClick={onClose}>取消</Button>
          <Button type="primary" onClick={onConfirm}>
            确定
          </Button>
        </Space>
      }
      {...drawerConfig}
    >
      <FormPro {...formProps} {...formAttrs} onFinish={onFinish} />
    </Drawer>
  )
}

export const drawerFormMethod = (
  item: DrawerFormType
): Promise<{ values: any; formValue: any }> => {
  return createElement(<DrawerForm {...item} />) as any
}
