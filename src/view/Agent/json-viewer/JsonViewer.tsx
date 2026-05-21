import JsonView from '@uiw/react-json-view'
import { memo } from 'react'

import style from './JsonViewer.module.less'

const JsonViewer = ({
  data,
  collapsed = 2,
}: {
  data: unknown
  collapsed?: number | boolean
}) => (
  <div className={style.jsonViewer}>
    <JsonView
      value={data ?? null}
      collapsed={collapsed}
      displayDataTypes={false}
      enableClipboard
      shortenTextAfterLength={80}
    />
  </div>
)

export default memo(JsonViewer)
