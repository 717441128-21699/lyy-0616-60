import React, { useEffect, useState, useCallback } from 'react'
import { Row, Col, Card, Button, Space, message, Statistic, Tabs, Tag } from 'antd'
import { PlusOutlined, ReloadOutlined, BellOutlined, CheckCircleOutlined, PauseCircleOutlined } from '@ant-design/icons'
import { AlertList, AlertForm, Loading, EmptyState } from '../components'
import alertService from '../services/alertService'
import type { PriceAlert } from '../types'



const AlertsPage: React.FC = () => {
  const [alerts, setAlerts] = useState<PriceAlert[]>([])
  const [loading, setLoading] = useState(true)
  const [formVisible, setFormVisible] = useState(false)
  const [editingAlert, setEditingAlert] = useState<PriceAlert | undefined>()
  const [activeTab, setActiveTab] = useState('all')
  const [stats, setStats] = useState({
    total: 0,
    active: 0,
    triggered: 0,
    disabled: 0
  })

  const loadData = useCallback(async () => {
    setLoading(true)
    try {
      const result = await alertService.getAlerts({ limit: 100 })
      const alertsData = result.data || result.items || []
      setAlerts(alertsData)
      
      const active = alertsData.filter(a => a.active).length
      const triggered = alertsData.filter(a => a.triggered).length
      const disabled = alertsData.filter(a => !a.active).length
      
      setStats({
        total: result.total || alertsData.length,
        active,
        triggered,
        disabled
      })
    } catch (error) {
      console.error('Load alerts failed:', error)
      message.error('加载提醒列表失败')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadData()
  }, [loadData])

  const handleAdd = () => {
    setEditingAlert(undefined)
    setFormVisible(true)
  }

  const handleEdit = (alert: PriceAlert) => {
    setEditingAlert(alert)
    setFormVisible(true)
  }

  const handleSuccess = () => {
    loadData()
  }

  const filteredAlerts = alerts.filter(alert => {
    switch (activeTab) {
      case 'active':
        return alert.active
      case 'triggered':
        return alert.triggered
      case 'disabled':
        return !alert.active
      default:
        return true
    }
  })

  const tabItems = [
    {
      key: 'all',
      label: (
        <Space>
          <BellOutlined />
          全部
          <Tag style={{ margin: 0 }}>{stats.total}</Tag>
        </Space>
      ),
      children: (
        <AlertList
          alerts={filteredAlerts}
          loading={loading}
          onEdit={handleEdit}
          onRefresh={loadData}
          showActions={true}
        />
      )
    },
    {
      key: 'active',
      label: (
        <Space>
          <CheckCircleOutlined style={{ color: '#52c41a' }} />
          运行中
          <Tag color="success" style={{ margin: 0 }}>{stats.active}</Tag>
        </Space>
      ),
      children: (
        <AlertList
          alerts={filteredAlerts}
          loading={loading}
          onEdit={handleEdit}
          onRefresh={loadData}
          showActions={true}
        />
      )
    },
    {
      key: 'triggered',
      label: (
        <Space>
          <BellOutlined style={{ color: '#faad14' }} />
          已触发
          <Tag color="warning" style={{ margin: 0 }}>{stats.triggered}</Tag>
        </Space>
      ),
      children: (
        <AlertList
          alerts={filteredAlerts}
          loading={loading}
          onEdit={handleEdit}
          onRefresh={loadData}
          showActions={true}
        />
      )
    },
    {
      key: 'disabled',
      label: (
        <Space>
          <PauseCircleOutlined style={{ color: '#8c8c8c' }} />
          已停用
          <Tag style={{ margin: 0 }}>{stats.disabled}</Tag>
        </Space>
      ),
      children: (
        <AlertList
          alerts={filteredAlerts}
          loading={loading}
          onEdit={handleEdit}
          onRefresh={loadData}
          showActions={true}
        />
      )
    }
  ]

  if (loading) {
    return <Loading text="加载价格提醒..." />
  }

  return (
    <div>
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 16 }}>
        <div>
          <h1 className="page-title">价格提醒</h1>
          <p className="page-description">设置价格提醒，当资产价格达到目标时及时通知您</p>
        </div>
        <Space>
          <Button type="primary" icon={<PlusOutlined />} onClick={handleAdd}>
            创建提醒
          </Button>
          <Button icon={<ReloadOutlined />} onClick={loadData}>
            刷新
          </Button>
        </Space>
      </div>

      <Row gutter={[16, 16]} style={{ marginBottom: 24 }}>
        <Col xs={12} sm={6}>
          <Card className="card-hover">
            <Statistic
              title="总提醒数"
              value={stats.total}
              prefix={<BellOutlined style={{ color: '#1890ff' }} />}
            />
          </Card>
        </Col>
        <Col xs={12} sm={6}>
          <Card className="card-hover">
            <Statistic
              title="运行中"
              value={stats.active}
              valueStyle={{ color: '#52c41a' }}
              prefix={<CheckCircleOutlined />}
            />
          </Card>
        </Col>
        <Col xs={12} sm={6}>
          <Card className="card-hover">
            <Statistic
              title="已触发"
              value={stats.triggered}
              valueStyle={{ color: '#faad14' }}
              prefix={<BellOutlined />}
            />
          </Card>
        </Col>
        <Col xs={12} sm={6}>
          <Card className="card-hover">
            <Statistic
              title="已停用"
              value={stats.disabled}
              valueStyle={{ color: '#8c8c8c' }}
              prefix={<PauseCircleOutlined />}
            />
          </Card>
        </Col>
      </Row>

      <Card style={{ padding: 0 }} bodyStyle={{ padding: 0 }}>
        {alerts.length > 0 ? (
          <Tabs
            activeKey={activeTab}
            onChange={setActiveTab}
            items={tabItems}
            style={{ padding: '0 24px' }}
          />
        ) : (
          <div style={{ padding: 48 }}>
            <EmptyState
              title="暂无价格提醒"
              description="创建价格提醒，当资产价格达到您设定的目标时及时通知您"
              actionText="创建提醒"
              onAction={handleAdd}
              icon={<BellOutlined style={{ fontSize: 48, color: '#faad14' }} />}
            />
          </div>
        )}
      </Card>

      <AlertForm
        visible={formVisible}
        onCancel={() => setFormVisible(false)}
        onSuccess={handleSuccess}
        initialData={editingAlert}
      />
    </div>
  )
}

export default AlertsPage
