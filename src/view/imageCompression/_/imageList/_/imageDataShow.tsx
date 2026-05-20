import { FC, memo } from 'react'
import { isTrue } from '@ht/utils-scm-tool'
import { Image, Space } from 'antd'
import { filesize } from 'filesize'
import style from '../index.module.less'
const imageDataShow: FC<any> = (props) => {
  const { value = {} } = props
  const { url, width, height, size, type, name } = value
  return (
    <Space data-if={isTrue(value)}>
      <div>
        <Image className={style.imageBlock} width={80} height={80} src={url} />
      </div>
      <div>
        <div data-if={isTrue(name)}>名称: {name}</div>
        <div>
          尺寸: {width} x {height}
        </div>
        <div>体积: {filesize(size)}</div>
        <div>类型: {type}</div>
      </div>
    </Space>
  )
}
export default memo(imageDataShow)
