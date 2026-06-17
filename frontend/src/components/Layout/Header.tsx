import React, { useState } from 'react'
import { Layout, Input, Badge, Avatar, Dropdown, Button, Space } from 'antd'
import {
  SearchOutlined,
  BellOutlined,
  UserOutlined,
  LogoutOutlined,
  SettingOutlined,
  MenuFoldOutlined,
  MenuUnfoldOutlined
} from '@ant-design/icons'
import { useNavigate } from 'react-router-dom'
import useAuthStore from '../../store/authStore'
import { formatSymbol } from '../../utils/format'
import type { MenuProps } from 'antd/es/menu'

const { Header: AntHeader } = Layout

export interface HeaderProps {
  collapsed?: boolean
  onToggle?: () => void
  onSearch?: (query: string) => void
  searchPlaceholder?: string
}

const Header: React.FC<HeaderProps> = ({
  collapsed,
  onToggle,
  onSearch,
  searchPlaceholder = '搜索资产代码或名称...'
}) => {
  const navigate = useNavigate()
  const { user, logout } = useAuthStore()
  const [searchValue, setSearchValue] = useState('')
  const [notificationCount] = useState(3)

  const handleSearch = (value: string) => {
    if (onSearch) {
      onSearch(value)
    } else {
      navigate(`/market?search=${encodeURIComponent(value)}`)
    }
  }

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  const userMenuItems: MenuProps['items'] = [
    {
      key: 'profile',
      icon: <UserOutlined />,
      label: '个人资料',
      onClick: () => navigate('/profile')
    },
    {
      key: 'settings',
      icon: <SettingOutlined />,
      label: '账户设置',
      onClick: () => navigate('/settings')
    },
    {
      type: 'divider'
    },
    {
      key: 'logout',
      icon: <LogoutOutlined />,
      label: '退出登录',
      onClick: handleLogout
    }
  ]

  const notificationItems: MenuProps['items'] = [
    {
      key: '1',
      label: 'BTC 价格突破 $50,000',
      extra: '刚刚'
    },
    {
      key: '2',
      label: 'ETH 下跌超过 5%',
      extra: '10分钟前'
    },
    {
      key: '3',
      label: '投资组合收益更新',
      extra: '1小时前'
    },
    {
      type: 'divider'
    },
    {
      key: 'view-all',
      label: '查看全部通知',
      onClick: () => navigate('/notifications')
    }
  ]

  return (
    <AntHeader
      style={{
        padding: '0 24px',
        background: '#fff',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        boxShadow: '0 1px 4px rgba(0, 21, 41, 0.08)',
        position: 'sticky',
        top: 0,
        zIndex: 100,
        height: 64
      }}
    >
      <Space size={24} style={{ flex: 1 }}>
        <Button
          type="text"
          icon={collapsed ? <MenuUnfoldOutlined /> : <MenuFoldOutlined />}
          onClick={onToggle}
          style={{ fontSize: '16px', width: 64, height: 64 }}
        />
        <Input
          prefix={<SearchOutlined style={{ color: 'rgba(0, 0, 0, 0.25)' }} />}
          placeholder={searchPlaceholder}
          value={searchValue}
          onChange={(e) => setSearchValue(e.target.value)}
          onPressEnter={(e) => handleSearch((e.target as HTMLInputElement).value)}
          allowClear
          style={{ maxWidth: 400 }}
        />
      </Space>

      <Space size={16}>
        <Dropdown
          menu={{ items: notificationItems }}
          placement="bottomRight"
          trigger={['click']}
        >
          <Badge count={notificationCount} offset={[-2, 2]}>
            <Button
              type="text"
              icon={<BellOutlined style={{ fontSize: 18 }} />}
              style={{ width: 40, height: 40 }}
            />
          </Badge>
        </Dropdown>

        {user ? (
          <Dropdown
            menu={{ items: userMenuItems }}
            placement="bottomRight"
            trigger={['click']}
          >
            <Space style={{ cursor: 'pointer', padding: '0 8px' }}>
              <Avatar
                src={user.avatar || undefined}
                icon={!user.avatar && <UserOutlined />}
                size={32}
              />
              <span style={{ color: 'rgba(0, 0, 0, 0.85)' }}>
                {formatSymbol(user.username)}
              </span>
            </Space>
          </Dropdown>
        ) : (
          <Button type="primary" onClick={() => navigate('/login')}>
            登录
          </Button>
        )}
      </Space>
    </AntHeader>
  )
}

export default Header
