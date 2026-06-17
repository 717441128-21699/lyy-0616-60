import React, { useState } from 'react'
import { Layout, Menu } from 'antd'
import {
  LineChartOutlined,
  WalletOutlined,
  BellOutlined,
  StarOutlined,
  CommentOutlined,
  SettingOutlined,
  HomeOutlined,
  BarChartOutlined
} from '@ant-design/icons'
import { useLocation, useNavigate } from 'react-router-dom'
import type { MenuProps } from 'antd/es/menu'

const { Sider } = Layout

export interface SidebarProps {
  collapsed?: boolean
  onCollapse?: (collapsed: boolean) => void
}

type MenuItem = Required<MenuProps>['items'][number]

const Sidebar: React.FC<SidebarProps> = ({ collapsed, onCollapse }) => {
  const location = useLocation()
  const navigate = useNavigate()
  const [selectedKey, setSelectedKey] = useState<string>(location.pathname)

  const menuItems: MenuItem[] = [
    {
      key: '/',
      icon: <HomeOutlined />,
      label: '首页',
      onClick: () => navigate('/')
    },
    {
      key: '/market',
      icon: <BarChartOutlined />,
      label: '市场行情',
      onClick: () => navigate('/market')
    },
    {
      key: '/portfolio',
      icon: <WalletOutlined />,
      label: '投资组合',
      onClick: () => navigate('/portfolio')
    },
    {
      key: '/watchlist',
      icon: <StarOutlined />,
      label: '自选列表',
      onClick: () => navigate('/watchlist')
    },
    {
      key: '/alerts',
      icon: <BellOutlined />,
      label: '价格提醒',
      onClick: () => navigate('/alerts')
    },
    {
      key: '/charts',
      icon: <LineChartOutlined />,
      label: '图表分析',
      onClick: () => navigate('/charts')
    },
    {
      key: '/comments',
      icon: <CommentOutlined />,
      label: '评论讨论',
      onClick: () => navigate('/comments')
    },
    {
      key: '/settings',
      icon: <SettingOutlined />,
      label: '设置',
      onClick: () => navigate('/settings')
    }
  ]

  const handleMenuClick = ({ key }: { key: string }) => {
    setSelectedKey(key)
  }

  return (
    <Sider
      collapsible
      collapsed={collapsed}
      onCollapse={onCollapse}
      breakpoint="lg"
      collapsedWidth="64"
      style={{
        overflow: 'auto',
        height: '100vh',
        position: 'sticky',
        top: 0,
        left: 0
      }}
    >
      <div
        style={{
          height: 64,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: 'white',
          fontSize: collapsed ? 20 : 18,
          fontWeight: 'bold',
          backgroundColor: 'rgba(255, 255, 255, 0.1)',
          margin: 16,
          borderRadius: 8
        }}
      >
        {collapsed ? '💎' : '💎 CryptoTrader'}
      </div>
      <Menu
        theme="dark"
        mode="inline"
        selectedKeys={[selectedKey]}
        items={menuItems}
        onClick={handleMenuClick}
        style={{ borderRight: 0 }}
      />
    </Sider>
  )
}

export default Sidebar
