import { memo } from 'react'
import axios from 'axios'
import { Button } from 'antd'
const { post } = axios

const OpenAi = () => {
  const handleTest = async () => {
    const res = await post('http://localhost:3015/openAi/test')
    console.log(res)
  }
  return (
    <div>
      <Button type="primary" onClick={handleTest}>
        测试3
      </Button>
    </div>
  )
}

export default memo(OpenAi)
