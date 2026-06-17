import React, { useState } from 'react'
import {
  Table,
  Tag,
  Button,
  Space,
  Popconfirm,
  message,
  Tooltip,
  Typography,
  Progress,
  Avatar
} from 'antd'
import {
  EditOutlined,
  DeleteOutlined,
  RiseOutlined,
  FallOutlined,
  EyeOutlined
} from '@ant-design/icons'
import NumberDisplay from '../Common/NumberDisplay'
import EmptyState from '../Common/EmptyState'
import Loading from '../Common/Loading'
import { ASSET_TYPE_COLORS, ASSET_TYPE_LABELS, PRICE_CHANGE_COLORS } from '../../utils/constants'
import {
  formatSymbol,
  formatPrice,
  formatQuantity,
  formatProfitLoss,
  formatProfitLossPercent,
  formatDate,
  formatRelativeTime,
  truncateText
} from '../../utils/format'
import portfolioService from '../../services/portfolioService'
import type { PortfolioWithValue, PortfolioWithAsset } from '../../types'
import type { TableProps } from 'antd/es/table'

const { Text } = Typography

export interface PortfolioTableProps {
  data: PortfolioWithValue[]
  stats?: PortfolioSummary | null
  loading?: boolean
  onEdit?: (portfolio: PortfolioWithAsset) => void
  onViewDetail?: (portfolio: PortfolioWithValue) => void
  onAdd?: () => void
  onRefresh?: () => void
  showActions?: boolean
  showSummary?: boolean
  pagination?: TableProps<PortfolioWithValue>['pagination']
  style?: React.CSSProperties
}

interface PortfolioSummary {
  totalValue: number
  totalCost: number
  totalProfitLoss: number
  totalProfitLossPercent: number
  bestPerformer: PortfolioWithValue | null
  worstPerformer: PortfolioWithValue | null
}

const PortfolioTable: React.FC<PortfolioTableProps> = ({
  data,
  stats = null,
  loading = false,
  onEdit,
  onViewDetail,
  onAdd,
  onRefresh,
  showActions = true,
  showSummary = true,
  pagination = { pageSize: 10, showSizeChanger: true, showTotal: (total) => `共 ${total} 条持仓` },
  style
}) => {
  const [actionLoading, setActionLoading] = useState<number | null>(null)

  const calculateSummary = (): PortfolioSummary => {
    if (!data || data.length === 0) {
      return {
        totalValue: 0,
        totalCost: 0,
        totalProfitLoss: 0,
        totalProfitLossPercent: 0,
        bestPerformer: null,
        worstPerformer: null
      }
    }

    let totalValue = 0
    let totalCost = 0

    data.forEach((item) => {
      totalValue += item.currentValue
      totalCost += item.totalCost || (item.avgCost * item.quantity)
    })

    const totalProfitLoss = totalValue - totalCost
    const totalProfitLossPercent = totalCost > 0 ? (totalProfitLoss / totalCost) * 100 : 0

    const sortedByProfit = [...data].sort(
      (a, b) => (b.profitLossPercent || 0) - (a.profitLossPercent || 0)
    )

    return {
      totalValue,
      totalCost,
      totalProfitLoss,
      totalProfitLossPercent,
      bestPerformer: sortedByProfit[0] || null,
      worstPerformer: sortedByProfit[sortedByProfit.length - 1] || null
    }
  }

  const localSummary = calculateSummary()
  
  const summary: PortfolioSummary = stats ? {
    totalValue: stats.totalValue ?? localSummary.totalValue,
    totalCost: stats.totalCost ?? localSummary.totalCost,
    totalProfitLoss: stats.totalProfitLoss ?? localSummary.totalProfitLoss,
    totalProfitLossPercent: stats.totalProfitLossPercent ?? localSummary.totalProfitLossPercent,
    bestPerformer: stats.bestPerformer ?? localSummary.bestPerformer,
    worstPerformer: stats.worstPerformer ?? localSummary.worstPerformer,
  } : localSummary

  const handleDelete = async (id: number) => {
    try {
      setActionLoading(id)
      await portfolioService.deletePortfolio(id)
      message.success('持仓已删除')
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

  const columns: TableProps<PortfolioWithValue>['columns'] = [
    {
      title: '资产',
      dataIndex: 'asset',
      key: 'asset',
      width: 220,
      fixed: 'left',
      render: (_, record) => {
        if (!record.asset) {
          return <Text type="secondary">未知资产</Text>
        }
        return (
          <Space>
            <Avatar
              style={{
                backgroundColor: `${ASSET_TYPE_COLORS[record.asset.type]}20`,
                color: ASSET_TYPE_COLORS[record.asset.type]
              }}
            >
              {record.asset.imageUrl ? (
                <img src={record.asset.imageUrl} alt={record.asset.symbol} />
              ) : (
                formatSymbol(record.asset.symbol).charAt(0)
              )}
            </Avatar>
            <div>
              <Space align="center">
                <span style={{ fontWeight: 500 }}>{formatSymbol(record.asset.symbol)}</span>
                <Tag color={ASSET_TYPE_COLORS[record.asset.type]} style={{ margin: 0 }}>
                  {ASSET_TYPE_LABELS[record.asset.type]}
                </Tag>
              </Space>
              <Text type="secondary" style={{ fontSize: 12 }}>
                {truncateText(record.asset.name, 20)}
              </Text>
            </div>
          </Space>
        )
      }
    },
    {
      title: '持仓数量',
      dataIndex: 'quantity',
      key: 'quantity',
      width: 120,
      render: (quantity, record) => (
        <div>
          <div style={{ fontWeight: 500 }}>{formatQuantity(quantity)}</div>
          {record.asset && (
            <Text type="secondary" style={{ fontSize: 12 }}>
              ≈ ${formatPrice(quantity * record.asset.currentPrice)}
            </Text>
          )}
        </div>
      )
    },
    {
      title: '当前价格',
      key: 'currentPrice',
      width: 120,
      render: (_, record) => {
        if (!record.asset) return '-'
        return (
          <div>
            <NumberDisplay value={record.asset.currentPrice} type="price" prefix="$" />
            {record.asset.change24h !== null && record.asset.change24h !== undefined && (
              <div style={{ fontSize: 12 }}>
                <NumberDisplay value={record.asset.change24h} type="change" />
              </div>
            )}
          </div>
        )
      }
    },
    {
      title: '平均成本',
      dataIndex: 'avgCost',
      key: 'avgCost',
      width: 120,
      render: (avgCost) => <NumberDisplay value={avgCost} type="price" prefix="$" />
    },
    {
      title: '当前市值',
      dataIndex: 'currentValue',
      key: 'currentValue',
      width: 140,
      render: (value) => (
        <div style={{ fontWeight: 500 }}>
          <NumberDisplay value={value} type="price" prefix="$" />
        </div>
      )
    },
    {
      title: '盈亏金额',
      dataIndex: 'profitLoss',
      key: 'profitLoss',
      width: 140,
      render: (value) => (
        <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
          {value > 0 ? (
            <RiseOutlined style={{ color: PRICE_CHANGE_COLORS.up }} />
          ) : value < 0 ? (
            <FallOutlined style={{ color: PRICE_CHANGE_COLORS.down }} />
          ) : null}
          <span style={{ fontWeight: 500 }}>{formatProfitLoss(value)}</span>
        </div>
      )
    },
    {
      title: '收益率',
      dataIndex: 'profitLossPercent',
      key: 'profitLossPercent',
      width: 120,
      render: (value) => (
        <div>
          <div style={{ fontWeight: 500 }}>
            <NumberDisplay value={value} type="percent" />
          </div>
          <Progress
            percent={Math.abs(value)}
            size="small"
            showInfo={false}
            strokeColor={
              value >= 0 ? PRICE_CHANGE_COLORS.up : PRICE_CHANGE_COLORS.down
            }
            style={{ width: 60, marginTop: 4 }}
          />
        </div>
      )
    },
    {
      title: '持仓占比',
      key: 'allocation',
      width: 120,
      render: (_, record) => {
        const allocation = summary.totalValue > 0 ? (record.currentValue / summary.totalValue) * 100 : 0
        return (
          <div>
            <div style={{ fontWeight: 500 }}>
              <NumberDisplay value={allocation} type="percent" />
            </div>
            <Progress
              percent={allocation}
              size="small"
              showInfo={false}
              strokeColor="#1890ff"
              style={{ width: 60, marginTop: 4 }}
            />
          </div>
        )
      }
    },
    {
      title: '备注',
      dataIndex: 'notes',
      key: 'notes',
      width: 150,
      ellipsis: { showTitle: false },
      render: (notes) =>
        notes ? (
          <Tooltip title={notes}>
            <Text type="secondary">{truncateText(notes, 15)}</Text>
          </Tooltip>
        ) : (
          <Text type="secondary" style={{ fontStyle: 'italic' }}>
            无备注
          </Text>
        )
    },
    {
      title: '创建时间',
      dataIndex: 'createdAt',
      key: 'createdAt',
      width: 140,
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
          {onViewDetail && (
            <Tooltip title="查看详情">
              <Button
                type="text"
                icon={<EyeOutlined />}
                size="small"
                onClick={() => onViewDetail(record)}
              />
            </Tooltip>
          )}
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
            title="确定删除此持仓？"
            description="删除后将无法恢复持仓记录"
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
    return <Loading text="加载投资组合..." />
  }

  if (!data || data.length === 0) {
    return (
      <EmptyState
        title="暂无持仓"
        description="开始添加您的第一笔持仓，追踪您的投资表现"
        actionText="添加持仓"
        onAction={onAdd}
      />
    )
  }

  return (
    <div style={style}>
      {showSummary && (
        <div
          style={{
            padding: 24,
            backgroundColor: '#fff',
            borderRadius: 12,
            marginBottom: 16,
            boxShadow: '0 1px 4px rgba(0, 21, 41, 0.08)'
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 16 }}>
            <div>
              <Text type="secondary" style={{ fontSize: 14 }}>
                总资产
              </Text>
              <div
                style={{
                  fontSize: 32,
                  fontWeight: 'bold',
                  marginTop: 8,
                  color: '#1a1a1a'
                }}
              >
                <NumberDisplay value={summary.totalValue} type="price" prefix="$" />
              </div>
              <div style={{ marginTop: 8, display: 'flex', alignItems: 'center', gap: 8 }}>
                <span
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 4,
                    color:
                      summary.totalProfitLoss >= 0
                        ? PRICE_CHANGE_COLORS.up
                        : PRICE_CHANGE_COLORS.down,
                    fontWeight: 500
                  }}
                >
                  {summary.totalProfitLoss >= 0 ? (
                    <RiseOutlined />
                  ) : (
                    <FallOutlined />
                  )}
                  {formatProfitLoss(summary.totalProfitLoss)}
                </span>
                <span
                  style={{
                    color:
                      summary.totalProfitLoss >= 0
                        ? PRICE_CHANGE_COLORS.up
                        : PRICE_CHANGE_COLORS.down,
                    fontWeight: 500
                  }}
                >
                  ({formatProfitLossPercent(summary.totalProfitLossPercent)})
                </span>
              </div>
            </div>

            <div style={{ display: 'flex', gap: 32 }}>
              {summary.bestPerformer && summary.bestPerformer.asset && (
                <div style={{ textAlign: 'right' }}>
                  <Text type="secondary" style={{ fontSize: 12 }}>
                    最佳表现
                  </Text>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 4, justifyContent: 'flex-end' }}>
                    <Tag color="success">
                      {formatSymbol(summary.bestPerformer.asset.symbol)}
                    </Tag>
                    <NumberDisplay
                      value={summary.bestPerformer.profitLossPercent}
                      type="percent"
                      style={{ fontWeight: 500 }}
                    />
                  </div>
                </div>
              )}
              {summary.worstPerformer && summary.worstPerformer.asset && (
                <div style={{ textAlign: 'right' }}>
                  <Text type="secondary" style={{ fontSize: 12 }}>
                    最差表现
                  </Text>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 4, justifyContent: 'flex-end' }}>
                    <Tag color="error">
                      {formatSymbol(summary.worstPerformer.asset.symbol)}
                    </Tag>
                    <NumberDisplay
                      value={summary.worstPerformer.profitLossPercent}
                      type="percent"
                      style={{ fontWeight: 500 }}
                    />
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      <Table<PortfolioWithValue>
        columns={columns}
        dataSource={data}
        rowKey="id"
        pagination={pagination}
        loading={loading}
        scroll={{ x: 1400 }}
      />
    </div>
  )
}

export default PortfolioTable
