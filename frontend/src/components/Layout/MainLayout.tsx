import React, { useState } from 'react'
import { Layout } from 'antd'
import Header from './Header'
import Sidebar from './Sidebar'

const { Content } = Layout

export interface MainLayoutProps {
  children: React.ReactNode
  onSearch?: (query: string) => void
}

const MainLayout: React.FC<MainLayoutProps> = ({ children, onSearch }) => {
  const [collapsed, setCollapsed] = useState(false)

  const toggleCollapse = () => {
    setCollapsed(!collapsed)
  }

  return (
    <Layout style={{ minHeight: '100vh' }}>
      <Sidebar collapsed={collapsed} onCollapse={setCollapsed} />
      <Layout>
        <Header collapsed={collapsed} onToggle={toggleCollapse} onSearch={onSearch} />
        <Content
          style={{
            margin: '24px',
            padding: 24,
            minHeight: 280,
            background: '#f5f5f5',
            borderRadius: 8
          }}
        >
          {children}
        </Content>
      </Layout>
    </Layout>
  )
}

export default MainLayout
