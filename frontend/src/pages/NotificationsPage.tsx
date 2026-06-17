import React, { useEffect, useState, useCallback } from 'react'
import {
  Row,
  Col,
  Card,
  List,
  Button,
  Space,
  Typography,
  message,
  Statistic,
  Tabs,
  Tag,
  Empty,
  Popconfirm,
  Tooltip,
  Avatar
} from 'antd'
import {
  BellOutlined,
  CheckCircleOutlined,
  DeleteOutlined,
  ReadOutlined,
  ReloadOutlined,
  ClearOutlined
} from '@ant-design/icons'
import { Loading, EmptyState } from '../components'
import notificationService from '../services/notificationService'
import {
  NOTIFICATION_TYPE_LABELS,
  NOTIFICATION_TYPE_COLORS
} from '../utils/constants'
import { formatRelativeTime, formatDate } from '../utils/format'
import type { Notification, NotificationType } from '../types'

const { Text, Paragraph } = Typography

const NotificationsPage: React.FC = () => {
  const [notifications, setNotifications] = useState<Notification[]>([])
  const [loading, setLoading] = useState(true)
  const [actionLoading, setActionLoading] = useState<number | null>(null)
  const [activeTab, setActiveTab] = useState<'all' | 'unread'>('all')
  const [stats, setStats] = useState<{
    total: number
    unread: number
    read: number
    byType: Record<string, number>
  }>({
    total: 0,
    unread: 0,
    read: 0,
    byType: {
      price_alert: 0,
      system: 0,
      comment_reply: 0,
      portfolio_update: 0,
      comment: 0,
      watchlist: 0
    }
  })

  const loadData = useCallback(async () => {
    setLoading(true)
    try {
      const [notificationsRes, statsRes] = await Promise.all([
        notificationService.getNotifications({ limit: 100 }),
        notificationService.getNotificationStats()
      ])
      const notificationsData = notificationsRes.data || notificationsRes.items || []
      setNotifications(notificationsData)
      setStats({
        total: statsRes.total || 0,
        unread: statsRes.unread || 0,
        read: statsRes.read || (statsRes.total || 0) - (statsRes.unread || 0),
        byType: {
          price_alert: statsRes.byType?.price_alert || 0,
          system: statsRes.byType?.system || 0,
          comment_reply: statsRes.byType?.comment_reply || 0,
          portfolio_update: statsRes.byType?.portfolio_update || 0,
          watchlist: statsRes.byType?.watchlist || 0,
        }
      })
    } catch (error) {
      console.error('Load notifications failed:', error)
      message.error('加载通知失败')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadData()
  }, [loadData])

  const handleMarkAsRead = async (notificationId: number) => {
    try {
      setActionLoading(notificationId)
      await notificationService.markAsRead(notificationId)
      message.success('已标记为已读')
      await loadData()
    } catch (error) {
      console.error('Mark as read failed:', error)
      message.error('操作失败')
    } finally {
      setActionLoading(null)
    }
  }

  const handleMarkAllAsRead = async () => {
    try {
      const result = await notificationService.markAllAsRead()
      message.success(`已标记 ${result.updated} 条通知为已读`)
      await loadData()
    } catch (error) {
      console.error('Mark all as read failed:', error)
      message.error('操作失败')
    }
  }

  const handleDelete = async (notificationId: number) => {
    try {
      setActionLoading(notificationId)
      await notificationService.deleteNotification(notificationId)
      message.success('通知已删除')
      await loadData()
    } catch (error) {
      console.error('Delete failed:', error)
      message.error('删除失败')
    } finally {
      setActionLoading(null)
    }
  }

  const handleClearAll = async () => {
    try {
      const result = await notificationService.clearNotifications()
      message.success(`已清空 ${result.deleted} 条通知`)
      await loadData()
    } catch (error) {
      console.error('Clear all failed:', error)
      message.error('清空失败')
    }
  }

  const handleClearRead = async () => {
    try {
      const result = await notificationService.clearReadNotifications()
      message.success(`已清除 ${result.deleted} 条已读通知`)
      await loadData()
    } catch (error) {
      console.error('Clear read failed:', error)
      message.error('清除失败')
    }
  }

  const filteredNotifications = notifications.filter(n => {
    if (activeTab === 'unread') {
      return !n.read
    }
    return true
  })

  const getTypeIcon = (type: NotificationType) => {
    switch (type) {
      case 'price_alert':
        return <BellOutlined style={{ color: NOTIFICATION_TYPE_COLORS[type] }} />
      case 'system':
        return <ReadOutlined style={{ color: NOTIFICATION_TYPE_COLORS[type] }} />
      case 'comment_reply':
        return <ReadOutlined style={{ color: NOTIFICATION_TYPE_COLORS[type] }} />
      case 'portfolio_update':
        return <ReadOutlined style={{ color: NOTIFICATION_TYPE_COLORS[type] }} />
      default:
        return <BellOutlined />
    }
  }

  const tabItems = [
    {
      key: 'all' as const,
      label: (
        <Space>
          <BellOutlined />
          全部
          <Tag style={{ margin: 0 }}>{stats.total}</Tag>
        </Space>
      ),
      children: (
        <List<Notification>
          dataSource={filteredNotifications}
          loading={loading}
          renderItem={(item) => (
            <List.Item
              key={item.id}
              style={{
                padding: 16,
                backgroundColor: item.read ? 'transparent' : '#e6f7ff',
                borderLeft: `4px solid ${item.read ? 'transparent' : '#1890ff'}`,
                marginBottom: 8,
                borderRadius: 8
              }}
              actions={[
                !item.read && (
                  <Tooltip title="标记已读">
                    <Button
                      type="text"
                      icon={<CheckCircleOutlined />}
                      size="small"
                      onClick={() => handleMarkAsRead(item.id)}
                      loading={actionLoading === item.id}
                    />
                  </Tooltip>
                ),
                <Popconfirm
                  title="确定删除此通知？"
                  onConfirm={() => handleDelete(item.id)}
                  okText="删除"
                  cancelText="取消"
                  okButtonProps={{ danger: true }}
                >
                  <Tooltip title="删除">
                    <Button
                      type="text"
                      danger
                      icon={<DeleteOutlined />}
                      size="small"
                      loading={actionLoading === item.id}
                    />
                  </Tooltip>
                </Popconfirm>
              ]}
            >
              <List.Item.Meta
                avatar={
                  <Avatar
                    style={{
                      backgroundColor: `${NOTIFICATION_TYPE_COLORS[item.type]}20`,
                      color: NOTIFICATION_TYPE_COLORS[item.type]
                    }}
                    icon={getTypeIcon(item.type)}
                  />
                }
                title={
                  <Space style={{ width: '100%', justifyContent: 'space-between' }}>
                    <Space>
                      <Text strong>{item.title}</Text>
                      <Tag color={NOTIFICATION_TYPE_COLORS[item.type]} style={{ margin: 0 }}>
                        {NOTIFICATION_TYPE_LABELS[item.type]}
                      </Tag>
                      {!item.read && (
                        <Tag color="blue" style={{ margin: 0 }}>
                          新
                        </Tag>
                      )}
                    </Space>
                    <Tooltip title={formatDate(item.createdAt)}>
                      <Text type="secondary" style={{ fontSize: 12 }}>
                        {formatRelativeTime(item.createdAt)}
                      </Text>
                    </Tooltip>
                  </Space>
                }
                description={
                  <Paragraph style={{ margin: 0, marginTop: 8 }}>
                    {item.message}
                  </Paragraph>
                }
              />
            </List.Item>
          )}
          locale={{
            emptyText: loading ? <Loading text="加载中..." /> : (
              <Empty
                description={activeTab === 'unread' ? '暂无未读通知' : '暂无通知'}
                image={Empty.PRESENTED_IMAGE_SIMPLE}
              />
            )
          }}
        />
      )
    },
    {
      key: 'unread' as const,
      label: (
        <Space>
          <BellOutlined style={{ color: '#1890ff' }} />
          未读
          <Tag color="blue" style={{ margin: 0 }}>{stats.unread}</Tag>
        </Space>
      ),
      children: (
        <List<Notification>
          dataSource={filteredNotifications}
          loading={loading}
          renderItem={(item) => (
            <List.Item
              key={item.id}
              style={{
                padding: 16,
                backgroundColor: '#e6f7ff',
                borderLeft: '4px solid #1890ff',
                marginBottom: 8,
                borderRadius: 8
              }}
              actions={[
                <Tooltip title="标记已读">
                  <Button
                    type="text"
                    icon={<CheckCircleOutlined />}
                    size="small"
                    onClick={() => handleMarkAsRead(item.id)}
                    loading={actionLoading === item.id}
                  />
                </Tooltip>,
                <Popconfirm
                  title="确定删除此通知？"
                  onConfirm={() => handleDelete(item.id)}
                  okText="删除"
                  cancelText="取消"
                  okButtonProps={{ danger: true }}
                >
                  <Tooltip title="删除">
                    <Button
                      type="text"
                      danger
                      icon={<DeleteOutlined />}
                      size="small"
                      loading={actionLoading === item.id}
                    />
                  </Tooltip>
                </Popconfirm>
              ]}
            >
              <List.Item.Meta
                avatar={
                  <Avatar
                    style={{
                      backgroundColor: `${NOTIFICATION_TYPE_COLORS[item.type]}20`,
                      color: NOTIFICATION_TYPE_COLORS[item.type]
                    }}
                    icon={getTypeIcon(item.type)}
                  />
                }
                title={
                  <Space style={{ width: '100%', justifyContent: 'space-between' }}>
                    <Space>
                      <Text strong>{item.title}</Text>
                      <Tag color={NOTIFICATION_TYPE_COLORS[item.type]} style={{ margin: 0 }}>
                        {NOTIFICATION_TYPE_LABELS[item.type]}
                      </Tag>
                      <Tag color="blue" style={{ margin: 0 }}>
                        新
                      </Tag>
                    </Space>
                    <Tooltip title={formatDate(item.createdAt)}>
                      <Text type="secondary" style={{ fontSize: 12 }}>
                        {formatRelativeTime(item.createdAt)}
                      </Text>
                    </Tooltip>
                  </Space>
                }
                description={
                  <Paragraph style={{ margin: 0, marginTop: 8 }}>
                    {item.message}
                  </Paragraph>
                }
              />
            </List.Item>
          )}
          locale={{
            emptyText: loading ? <Loading text="加载中..." /> : (
              <Empty
                description="暂无未读通知"
                image={Empty.PRESENTED_IMAGE_SIMPLE}
              />
            )
          }}
        />
      )
    }
  ]

  if (loading) {
    return <Loading text="加载通知..." />
  }

  return (
    <div>
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 16 }}>
        <div>
          <h1 className="page-title">通知中心</h1>
          <p className="page-description">查看和管理您的所有系统通知和价格提醒</p>
        </div>
        <Space>
          {stats.unread > 0 && (
            <Button
              icon={<CheckCircleOutlined />}
              onClick={handleMarkAllAsRead}
            >
              全部已读
            </Button>
          )}
          {stats.read > 0 && (
            <Button
              icon={<ClearOutlined />}
              onClick={handleClearRead}
            >
              清除已读
            </Button>
          )}
          {notifications.length > 0 && (
            <Popconfirm
              title="确定清空所有通知？"
              description="此操作将删除所有通知，无法恢复"
              onConfirm={handleClearAll}
              okText="清空"
              cancelText="取消"
              okButtonProps={{ danger: true }}
            >
              <Button danger icon={<DeleteOutlined />}>
                清空全部
              </Button>
            </Popconfirm>
          )}
          <Button icon={<ReloadOutlined />} onClick={loadData}>
            刷新
          </Button>
        </Space>
      </div>

      <Row gutter={[16, 16]} style={{ marginBottom: 24 }}>
        <Col xs={12} sm={6}>
          <Card className="card-hover">
            <Statistic
              title="全部通知"
              value={stats.total}
              prefix={<BellOutlined style={{ color: '#1890ff' }} />}
            />
          </Card>
        </Col>
        <Col xs={12} sm={6}>
          <Card className="card-hover">
            <Statistic
              title="未读通知"
              value={stats.unread}
              valueStyle={{ color: '#1890ff' }}
              prefix={<BellOutlined />}
            />
          </Card>
        </Col>
        <Col xs={12} sm={6}>
          <Card className="card-hover">
            <Statistic
              title="已读通知"
              value={stats.read}
              valueStyle={{ color: '#52c41a' }}
              prefix={<CheckCircleOutlined />}
            />
          </Card>
        </Col>
        <Col xs={12} sm={6}>
          <Card className="card-hover">
            <Statistic
              title="价格提醒"
              value={stats.byType.price_alert}
              valueStyle={{ color: '#faad14' }}
              prefix={<BellOutlined />}
            />
          </Card>
        </Col>
      </Row>

      <Card style={{ padding: 0 }} bodyStyle={{ padding: 0 }}>
        {notifications.length > 0 ? (
          <Tabs
            activeKey={activeTab}
            onChange={(key) => setActiveTab(key as 'all' | 'unread')}
            items={tabItems}
            style={{ padding: '0 24px' }}
          />
        ) : (
          <div style={{ padding: 48 }}>
            <EmptyState
              title="暂无通知"
              description="当有价格提醒、系统通知或评论回复时，将在此处显示"
              icon={<BellOutlined style={{ fontSize: 48, color: '#1890ff' }} />}
            />
          </div>
        )}
      </Card>
    </div>
  )
}

export default NotificationsPage
