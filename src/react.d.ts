type ObjectMap<Key extends string | number | symbol = any, Value = any> = {
  [key in Key]: Value
}
declare module '*.module.less' {
  const classes: { [key: string]: string }
  export default classes
}

declare module '@/view/*' {
  import type { ComponentType } from 'react'
  const Component: ComponentType<any>
  export default Component
}

declare module '*.less'

// Electron IPC Renderer 类型定义
interface Window {
  ipcRenderer?: {
    on(...args: Parameters<import('electron').IpcRenderer['on']>): void
    off(...args: Parameters<import('electron').IpcRenderer['off']>): void
    send(...args: Parameters<import('electron').IpcRenderer['send']>): void
    invoke(...args: Parameters<import('electron').IpcRenderer['invoke']>): Promise<any>
    reload: () => Promise<void>
    terminalMethod: (command: string) => Promise<{ stdout: string; stderr: string }>
  }
}
