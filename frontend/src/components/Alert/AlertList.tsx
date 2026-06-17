import React, { useState } from 'react'
import {
  Table,
  Tag,
  Button,
  Space,
  Switch,
  Popconfirm,
  message,
  Tooltip,
  Typography
} from 'antd'
import {
  EditOutlined,
  DeleteOutlined,
  PlayCircleOutlined,
  PauseCircleOutlined,
  BellOutlined,
  BellFilled,
  ClockCircleOutlined
} from '@ant-design/icons'
import NumberDisplay from '../Common/NumberDisplay'
import EmptyState from '../Common/EmptyState'
import Loading from '../Common/Loading'
import {
  ALERT_CONDITION_LABELS,
  ASSET_TYPE_COLORS,
  ASSET_TYPE_LABELS,
  PRICE_CHANGE_COLORS
} from '../../utils/constants'
import { formatSymbol, formatDate, formatRelativeTime } from '../../utils/format'
import alertService from '../../services/alertService'
import type { PriceAlert, AlertCondition } from '../../types'
import type { TableProps } from 'antd/es/table'

const { Text } = Typography

export interface AlertListProps {
  alerts: PriceAlert[]
  loading?: boolean
  onEdit?: (alert: PriceAlert) => void
  onRefresh?: () => void
  showActions?: boolean
  pagination?: TableProps<PriceAlert>['pagination']
  style?: React.CSSProperties
}

const AlertList: React.FC<AlertListProps> = ({
  alerts,
  loading = false,
  onEdit,
  onRefresh,
  showActions = true,
  pagination = { pageSize: 10, showSizeChanger: true, showTotal: (total) => `共 ${total} 条提醒` },
  style
}) => {
  const [actionLoading, setActionLoading] = useState<number | null>(null)

  const handleToggleActive = async (alert: PriceAlert, checked: boolean) => {
    try {
      setActionLoading(alert.id)
      await alertService.updateAlert(alert.id, { active: checked })
      message.success(checked ? '提醒已启用' : '提醒已禁用')
      if (onRefresh) {
        onRefresh()
      }
    } catch (error) {
      console.error('Toggle active failed:', error)
      message.error('操作失败')
    } finally {
      setActionLoading(null)
    }
  }

  const handleDelete = async (alertId: number) => {
    try {
      setActionLoading(alertId)
      await alertService.deleteAlert(alertId)
      message.success('提醒已删除')
      if (onRefresh) {
        onRefresh()
      }
    } catch (error) {
      console.error('Delete failed:', error)
      message.error('删除失败')
    } finally {
      setActionLoading(null)
    }
  }

  const handleTrigger = async (alert: PriceAlert) => {
    try {
      setActionLoading(alert.id)
      await alertService.triggerAlert(alert.id)
      message.success('提醒已触发')
      if (onRefresh) {
        onRefresh()
      }
    } catch (error) {
      console.error('Trigger failed:', error)
      message.error('触发失败')
    } finally {
      setActionLoading(null)
    }
  }

  const getConditionIcon = (condition: AlertCondition) => {
    switch (condition) {
      case 'above':
      case 'crosses_above':
        return <span style={{ color: PRICE_CHANGE_COLORS.up }}>↑</span>
      case 'below':
      case 'crosses_below':
        return <span style={{ color: PRICE_CHANGE_COLORS.down }}>↓</span>
      default:
        return null
    }
  }

  const columns: TableProps<PriceAlert>['columns'] = [
    {
      title: '资产',
      dataIndex: 'asset',
      key: 'asset',
      width: 200,
      render: (_, record) => {
        if (!record.asset) {
          return <Text type="secondary">未知资产</Text>
        }
        return (
          <Space>
            <div
              style={{
                width: 32,
                height: 32,
                borderRadius: '50%',
                backgroundColor: `${ASSET_TYPE_COLORS[record.asset.type]}20`,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: ASSET_TYPE_COLORS[record.asset.type],
                fontWeight: 'bold',
                fontSize: 12
              }}
            >
              {formatSymbol(record.asset.symbol).charAt(0)}
            </div>
            <div>
              <div style={{ fontWeight: 500 }}>{formatSymbol(record.asset.symbol)}</div>
              <Text type="secondary" style={{ fontSize: 12 }}>
                {record.asset.name}
              </Text>
            </div>
          </Space>
        )
      }
    },
    {
      title: '类型',
      dataIndex: ['asset', 'type'],
      key: 'type',
      width: 100,
      render: (type: unknown) => {
        const assetType = type as keyof typeof ASSET_TYPE_COLORS
        return (
          <Tag color={assetType ? ASSET_TYPE_COLORS[assetType] : 'default'}>
            {assetType ? ASSET_TYPE_LABELS[assetType] : '-'}
          </Tag>
        )
      }
    },
    {
      title: '目标价格',
      dataIndex: 'targetPrice',
      key: 'targetPrice',
      width: 150,
      render: (price, record) => (
        <Space direction="vertical" size={0}>
          <div style={{ fontWeight: 500 }}>
            <NumberDisplay value={price} type="price" prefix="$" />
          </div>
          <div style={{ fontSize: 12, color: '#999', display: 'flex', alignItems: 'center', gap: 4 }}>
            {getConditionIcon(record.condition)}
            {ALERT_CONDITION_LABELS[record.condition]}
          </div>
        </Space>
      )
    },
    {
      title: '当前价格',
      key: 'currentPrice',
      width: 120,
      render: (_, record) => {
        if (!record.asset) return '-'
        return <NumberDisplay value={record.asset.currentPrice} type="price" prefix="$" />
      }
    },
    {
      title: '状态',
      dataIndex: 'active',
      key: 'active',
      width: 120,
      render: (active, record) => (
        <Space>
          <Switch
            size="small"
            checked={active}
            loading={actionLoading === record.id}
            onChange={(checked) => handleToggleActive(record, checked)}
            checkedChildren={<PlayCircleOutlined />}
            unCheckedChildren={<PauseCircleOutlined />}
          />
          <Tag color={active ? 'success' : 'default'}>
            {active ? '运行中' : '已停用'}
          </Tag>
        </Space>
      )
    },
    {
      title: '触发记录',
      dataIndex: 'triggered',
      key: 'triggered',
      width: 120,
      render: (triggered, record) => (
        <Space direction="vertical" size={0}>
          {triggered ? (
            <>
              <Tag color="warning" icon={<BellFilled />}>
                已触发
              </Tag>
              {record.lastTriggeredAt && (
                <Tooltip title={formatDate(record.lastTriggeredAt)}>
                  <Text type="secondary" style={{ fontSize: 11 }}>
                    <ClockCircleOutlined /> {formatRelativeTime(record.lastTriggeredAt)}
                  </Text>
                </Tooltip>
              )}
            </>
          ) : (
            <Tag icon={<BellOutlined />}>未触发</Tag>
          )}
        </Space>
      )
    },
    {
      title: '冷却时间',
      dataIndex: 'cooldownHours',
      key: 'cooldownHours',
      width: 100,
      render: (hours) => `${hours}小时`
    },
    {
      title: '创建时间',
      dataIndex: 'createdAt',
      key: 'createdAt',
      width: 150,
      render: (date) => (
        <Tooltip title={formatDate(date)}>
          {formatRelativeTime(date)}
        </Tooltip>
      )
    }
  ]

  if (showActions) {
    columns.push({
      title: '操作',
      key: 'actions',
      width: 150,
      fixed: 'right',
      render: (_, record) => (
        <Space size="small">
          <Tooltip title="手动触发">
            <Button
              type="text"
              icon={<BellOutlined />}
              size="small"
              loading={actionLoading === record.id}
              onClick={() => handleTrigger(record)}
            />
          </Tooltip>
          {onEdit && (
            <Tooltip title="编辑">
              <Button
                type="text"
                icon={<EditOutlined />}
                size="small"
                onClick={() => onEdit(record)}
              />
            </Tooltip>
          )}
          <Popconfirm
            title="确定删除此提醒？"
            description="删除后无法恢复"
            onConfirm={() => handleDelete(record.id)}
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
                loading={actionLoading === record.id}
              />
            </Tooltip>
          </Popconfirm>
        </Space>
      )
    })
  }

  if (loading) {
    return <Loading text="加载提醒列表..." />
  }

  if (!alerts || alerts.length === 0) {
    return (
      <EmptyState
        title="暂无价格提醒"
        description="创建价格提醒，当资产价格达到您设定的目标时及时通知您"
        actionText="创建提醒"
        onAction={() => {}}
      />
    )
  }

  return (
    <div style={style}>
      <Table<PriceAlert>
        columns={columns}
        dataSource={alerts}
        rowKey="id"
        pagination={pagination}
        loading={loading}
        scroll={{ x: 1200 }}
      />
    </div>
  )
}

export default AlertList
