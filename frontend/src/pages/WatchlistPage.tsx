import React, { useEffect, useState, useCallback } from 'react'
import { Row, Col, Card, Table, Tag, Button, Space, Typography, message, Popconfirm, Tooltip, Statistic } from 'antd'
import { StarOutlined, StarFilled, DeleteOutlined, ReloadOutlined, PlusOutlined, RiseOutlined, FallOutlined } from '@ant-design/icons'
import { useNavigate } from 'react-router-dom'
import { NumberDisplay, Loading, EmptyState, AssetCard } from '../components'
import watchlistService from '../services/watchlistService'
import { ASSET_TYPE_LABELS, ASSET_TYPE_COLORS, PRICE_CHANGE_COLORS } from '../utils/constants'
import { formatSymbol, formatMarketCap, formatVolume, truncateText } from '../utils/format'
import type { WatchlistWithAsset, WatchlistStats } from '../types'
import type { TableProps } from 'antd/es/table'

const { Text } = Typography

const WatchlistPage: React.FC = () => {
  const navigate = useNavigate()

  const [watchlist, setWatchlist] = useState<WatchlistWithAsset[]>([])
  const [stats, setStats] = useState<WatchlistStats | null>(null)
  const [loading, setLoading] = useState(true)
  const [actionLoading, setActionLoading] = useState<number | null>(null)

  const loadData = useCallback(async () => {
    setLoading(true)
    try {
      const [watchlistRes, statsRes] = await Promise.all([
        watchlistService.getWatchlist({ limit: 100 }),
        watchlistService.getWatchlistStats()
      ])
      setWatchlist(watchlistRes.data || watchlistRes.items || [])
      setStats(statsRes)
    } catch (error) {
      console.error('Load watchlist failed:', error)
      message.error('加载自选列表失败')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadData()
  }, [loadData])

  const handleDelete = async (watchlistId: number, assetId: number) => {
    try {
      setActionLoading(assetId)
      await watchlistService.deleteWatchlist(watchlistId)
      message.success('已从自选移除')
      loadData()
    } catch (error) {
      console.error('Delete failed:', error)
      message.error('删除失败')
    } finally {
      setActionLoading(null)
    }
  }

  const handleClearAll = async () => {
    try {
      await watchlistService.clearWatchlist()
      message.success('已清空自选列表')
      loadData()
    } catch (error) {
      console.error('Clear failed:', error)
      message.error('清空失败')
    }
  }

  const handleViewDetail = (assetId: number) => {
    navigate(`/asset/${assetId}`)
  }

  const columns: TableProps<WatchlistWithAsset>['columns'] = [
    {
      title: '资产',
      dataIndex: 'asset',
      key: 'asset',
      width: 220,
      fixed: 'left',
      render: (_, record) => (
        <Space align="center" style={{ cursor: 'pointer' }} onClick={() => handleViewDetail(record.assetId)}>
          <div
            style={{
              width: 40,
              height: 40,
              borderRadius: '50%',
              backgroundColor: `${ASSET_TYPE_COLORS[record.asset.type]}20`,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: ASSET_TYPE_COLORS[record.asset.type],
              fontWeight: 'bold',
              fontSize: 16
            }}
          >
            {record.asset.imageUrl ? (
              <img src={record.asset.imageUrl} alt={record.asset.symbol} style={{ width: 32, height: 32, borderRadius: '50%' }} />
            ) : (
              formatSymbol(record.asset.symbol).charAt(0)
            )}
          </div>
          <div>
            <Space align="center">
              <Text strong style={{ fontSize: 15 }}>{formatSymbol(record.asset.symbol)}</Text>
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
    },
    {
      title: '当前价格',
      dataIndex: ['asset', 'currentPrice'],
      key: 'currentPrice',
      width: 140,
      align: 'right',
      render: (price) => (
        <div style={{ fontWeight: 500 }}>
          <NumberDisplay value={price} type="price" prefix="$" />
        </div>
      )
    },
    {
      title: '24h涨跌',
      dataIndex: ['asset', 'change24h'],
      key: 'change24h',
      width: 120,
      align: 'right',
      render: (change) => {
        const isPositive = (change ?? 0) >= 0
        return (
          <Space align="center" style={{ justifyContent: 'flex-end', width: '100%' }}>
            {isPositive ? (
              <RiseOutlined style={{ color: PRICE_CHANGE_COLORS.up }} />
            ) : (
              <FallOutlined style={{ color: PRICE_CHANGE_COLORS.down }} />
            )}
            <NumberDisplay value={change} type="change" style={{ fontWeight: 500 }} />
          </Space>
        )
      }
    },
    {
      title: '市值',
      dataIndex: ['asset', 'marketCap'],
      key: 'marketCap',
      width: 140,
      align: 'right',
      render: (value) => (
        <div style={{ fontWeight: 500 }}>
          {formatMarketCap(value)}
        </div>
      )
    },
    {
      title: '24h成交量',
      dataIndex: ['asset', 'volume24h'],
      key: 'volume24h',
      width: 140,
      align: 'right',
      render: (value) => formatVolume(value)
    },
    {
      title: '添加时间',
      dataIndex: 'createdAt',
      key: 'createdAt',
      width: 160,
      render: (date) => new Date(date).toLocaleDateString('zh-CN')
    },
    {
      title: '操作',
      key: 'actions',
      width: 100,
      fixed: 'right',
      align: 'center',
      render: (_, record) => (
        <Space size="small">
          <Popconfirm
            title="确定从自选移除？"
            onConfirm={() => handleDelete(record.id, record.assetId)}
            okText="删除"
            cancelText="取消"
            okButtonProps={{ danger: true }}
          >
            <Tooltip title="移除">
              <Button
                type="text"
                danger
                icon={<DeleteOutlined />}
                size="small"
                loading={actionLoading === record.assetId}
              />
            </Tooltip>
          </Popconfirm>
        </Space>
      )
    }
  ]

  if (loading) {
    return <Loading text="加载自选列表..." />
  }

  return (
    <div>
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 16 }}>
        <div>
          <h1 className="page-title">自选列表</h1>
          <p className="page-description">管理您关注的资产，实时追踪价格变动</p>
        </div>
        <Space>
          {watchlist.length > 0 && (
            <Popconfirm
              title="确定清空所有自选？"
              description="此操作将移除所有自选资产，无法恢复"
              onConfirm={handleClearAll}
              okText="清空"
              cancelText="取消"
              okButtonProps={{ danger: true }}
            >
              <Button danger icon={<DeleteOutlined />}>
                清空自选
              </Button>
            </Popconfirm>
          )}
          <Button type="primary" icon={<PlusOutlined />} onClick={() => navigate('/market')}>
            添加资产
          </Button>
          <Button icon={<ReloadOutlined />} onClick={loadData}>
            刷新
          </Button>
        </Space>
      </div>

      {stats && (
        <Row gutter={[16, 16]} style={{ marginBottom: 24 }}>
          <Col xs={12} sm={6}>
            <Card className="card-hover">
              <Statistic
                title="自选资产数"
                value={stats.totalAssets}
                prefix={<StarFilled style={{ color: '#faad14' }} />}
              />
            </Card>
          </Col>
          <Col xs={12} sm={6}>
            <Card className="card-hover">
              <Statistic
                title="总市值"
                value={stats.totalValue}
                precision={2}
                prefix="$"
                formatter={(value) => (value as number).toLocaleString()}
              />
            </Card>
          </Col>
          <Col xs={12} sm={6}>
            <Card className="card-hover">
              <Statistic
                title="上涨数量"
                value={stats.gainersCount}
                valueStyle={{ color: PRICE_CHANGE_COLORS.up }}
                prefix={<RiseOutlined />}
              />
            </Card>
          </Col>
          <Col xs={12} sm={6}>
            <Card className="card-hover">
              <Statistic
                title="下跌数量"
                value={stats.losersCount}
                valueStyle={{ color: PRICE_CHANGE_COLORS.down }}
                prefix={<FallOutlined />}
              />
            </Card>
          </Col>
        </Row>
      )}

      {watchlist.length > 0 ? (
        <>
          <Card title="卡片视图" style={{ marginBottom: 24 }}>
            <Row gutter={[16, 16]}>
              {watchlist.map((item) => (
                <Col xs={24} sm={12} lg={8} xl={6} key={item.id}>
                  <AssetCard
                    asset={item.asset}
                    onViewDetail={(asset) => handleViewDetail(asset.id)}
                    onToggleWatchlist={async () => {
                      await handleDelete(item.id, item.assetId)
                    }}
                    isWatched={true}
                  />
                </Col>
              ))}
            </Row>
          </Card>

          <Card title="列表视图">
            <Table<WatchlistWithAsset>
              columns={columns}
              dataSource={watchlist}
              rowKey="id"
              loading={loading}
              scroll={{ x: 1100 }}
              pagination={{
                pageSize: 10,
                showSizeChanger: true,
                showTotal: (total) => `共 ${total} 个自选`
              }}
              onRow={(record) => ({
                onClick: () => handleViewDetail(record.assetId),
                style: { cursor: 'pointer' }
              })}
            />
          </Card>
        </>
      ) : (
        <Card>
          <EmptyState
            title="暂无自选资产"
            description="添加您关注的资产到自选列表，实时追踪价格变动和市场动态"
            actionText="去行情页添加"
            onAction={() => navigate('/market')}
            icon={<StarOutlined style={{ fontSize: 48, color: '#faad14' }} />}
          />
        </Card>
      )}
    </div>
  )
}

export default WatchlistPage
