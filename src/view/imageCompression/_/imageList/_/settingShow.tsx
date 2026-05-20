import { FormInstance, Tooltip } from 'antd'
import { FC, useState } from 'react'
import { ExclamationCircleOutlined } from '@ant-design/icons'
import { isTrue } from '@ht/utils-scm-tool'
import { isBoolean } from '@ht/utils-scm-tool'
import { FormProType } from '@ht/components-form-pro-6'
import { useMemo } from 'react'
type NewType = {
  form: FormInstance
  listName: string
  configName: string
  defaultFormValue: any
  formColumns: FormProType['columns']
}

type SettingShowProps = NewType

const SettingShow: FC<SettingShowProps> = (props) => {
  const { form, listName, configName, defaultFormValue = {}, formColumns } = props
  const [configData, setConfigData] = useState({})
  const onOpenChange = (open: boolean) => {
    if (open) {
      const config = form.getFieldValue([...listName, `${configName}Config`]) || {}
      setConfigData(isTrue(config) ? config : defaultFormValue)
    }
  }
  const titleDom = useMemo(() => {
    const list =
      Object.keys(configData)
        .filter((key) => isTrue(configData[key]))
        .map((key) => {
          const { label } = formColumns?.find((item) => item.name === key) || {}
          return (
            <div key={key}>
              {label}:
              {isBoolean(configData[key]) ? (configData[key] ? '是' : '否') : configData[key]}
            </div>
          )
        }) || []
    return <div>{list}</div>
  }, [configData, formColumns])
  return (
    <Tooltip title={titleDom} onOpenChange={onOpenChange}>
      <ExclamationCircleOutlined />
    </Tooltip>
  )
}

export default SettingShow
