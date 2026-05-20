import { FC, memo, useEffect, useMemo } from 'react'
import { Outlet, useNavigate } from 'react-router-dom'
import { ConfigProvider, Layout, Menu } from 'antd'
import './index.less'
import zhCN from 'antd/locale/zh_CN'
import routerIndex from '@/router'
const { Header, Content, Footer } = Layout
const View: FC<any> = () => {
  const navigate = useNavigate()

  const routerList = useMemo(() => {
    return routerIndex.children.map((item) => {
      return {
        path: item.path,
        key: item.path,
        name: item.name,
        label: item.title,
        onClick: () => {
          navigate(item.path)
        },
      }
    })
  }, [])
  console.log('routerList', routerList)
  return (
    <ConfigProvider locale={zhCN}>
      <Layout className="layout-view">
        <Header>
          <Menu mode="horizontal" items={routerList} theme="dark" />
        </Header>
        <Content>
          <div className="layout-content-view">
            <div className="overflow-auto-div">
              <Outlet />
            </div>
          </div>
        </Content>
        <Footer>Footer</Footer>
      </Layout>
    </ConfigProvider>
  )
}

export default memo(View)
