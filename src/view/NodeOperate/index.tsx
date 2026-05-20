import { Button, Space } from '@ht/components-antd-6'
import React, { FC, memo } from 'react'

const NodeOperate: FC<any> = (props) => {
  // 刷新页面
  const handleReload = async () => {
    if (window.ipcRenderer) {
      await window.ipcRenderer.reload()
    } else {
      console.warn('[NodeOperate] window.ipcRenderer is not available, using fallback')
      // 降级方案：直接刷新页面
      window.location.reload()
    }
  }

  // 切换 Node 版本示例
  const terminalMethod = async (command: string) => {
    if (window.ipcRenderer) {
      try {
        // 使用 terminalMethod 执行命令（现在返回 Promise）
        const result = await window.ipcRenderer.terminalMethod(command)
        console.log('[NodeOperate] Terminal command result:', result)
      } catch (error) {
        console.error('[NodeOperate] Terminal command error:', error)
      }

      // 或者使用 invoke 调用主进程的方法
      // await window.ipcRenderer.invoke('switch-node', version)
    }
  }

  return (
    <Space vertical={true}>
      <Button type="primary" onClick={() => terminalMethod('node -v')}>
        查看当前Node版本
      </Button>
      <Button type="primary" onClick={() => terminalMethod('sudo n 20.19.0')}>
        切换Node 20
      </Button>
      <Button type="primary" onClick={() => terminalMethod('sudo n 18.20.5')}>
        切换Node 18
      </Button>

      <Button onClick={handleReload}>刷新页面</Button>
    </Space>
  )
}

export default memo(NodeOperate)
