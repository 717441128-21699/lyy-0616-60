import React, { useEffect, useState, useCallback } from 'react'
import { Row, Col, Card, Button, Space, Typography, Tag, message, Descriptions, Divider, Tabs } from 'antd'
import {
  StarOutlined,
  StarFilled,
  BellOutlined,
  ArrowLeftOutlined,
  RiseOutlined,
  FallOutlined
} from '@ant-design/icons'
import { useParams, useNavigate } from 'react-router-dom'
import {
  PriceChart,
  CommentList,
  CommentForm,
  AlertForm,
  Loading,
  EmptyState,
  NumberDisplay
} from '../components'
import assetService from '../services/assetService'
import watchlistService from '../services/watchlistService'
import commentService from '../services/commentService'
import useAuthStore from '../store/authStore'
import {
  ASSET_TYPE_LABELS,
  ASSET_TYPE_COLORS,
  PRICE_CHANGE_COLORS
} from '../utils/constants'
import {
  formatSymbol,
  formatMarketCap,
  formatVolume,
  formatDate
} from '../utils/format'
import type {
  AssetWithDetails,
  HistoricalPricePoint,
  TimeRange,
  CommentWithUser,
  Asset
} from '../types'

const { Title, Text } = Typography

const AssetDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const { isAuthenticated } = useAuthStore()

  const [asset, setAsset] = useState<AssetWithDetails | null>(null)
  const [priceHistory, setPriceHistory] = useState<HistoricalPricePoint[]>([])
  const [comments, setComments] = useState<CommentWithUser[]>([])
  const [loading, setLoading] = useState(true)
  const [loadingHistory, setLoadingHistory] = useState(false)
  const [inWatchlist, setInWatchlist] = useState(false)
  const [alertFormVisible, setAlertFormVisible] = useState(false)
  const [selectedTimeRange, setSelectedTimeRange] = useState<TimeRange>('24h')
  const [activeTab, setActiveTab] = useState('overview')
  const [sentimentStats, setSentimentStats] = useState<{ positive: number; negative: number; neutral: number; total: number; sentimentScore: number } | null>(null)

  const assetId = Number(id)

  const loadAsset = useCallback(async () => {
    if (!assetId) return
    setLoading(true)
    try {
      const result = await assetService.getAssetById(assetId)
      setAsset(result)
    } catch (error) {
      console.error('Load asset failed:', error)
      message.error('加载资产详情失败')
    } finally {
      setLoading(false)
    }
  }, [assetId])

  const loadPriceHistory = useCallback(async () => {
    if (!assetId) return
    setLoadingHistory(true)
    try {
      const history = await assetService.getPriceHistory(assetId, selectedTimeRange)
      setPriceHistory(history)
    } catch (error) {
      console.error('Load price history failed:', error)
      message.error('加载价格历史失败')
    } finally {
      setLoadingHistory(false)
    }
  }, [assetId, selectedTimeRange])

  const loadComments = useCallback(async () => {
    if (!assetId) return
    try {
      const result = await commentService.getCommentsByAsset(assetId, { limit: 50 })
      const commentsData = result.data || result.items || []
      setComments(commentsData)
    } catch (error) {
      console.error('Load comments failed:', error)
      message.error('加载评论失败')
    }
  }, [assetId])

  const loadWatchlistStatus = useCallback(async () => {
    if (!assetId || !isAuthenticated) return
    try {
      const result = await watchlistService.checkWatchlist(assetId)
      setInWatchlist(result.inWatchlist)
    } catch (error) {
      console.error('Check watchlist failed:', error)
    }
  }, [assetId, isAuthenticated])

  const loadSentimentStats = useCallback(async () => {
    if (!assetId) return
    try {
      const result = await commentService.getSentimentStats(assetId)
      setSentimentStats(result)
    } catch (error) {
      console.error('Load sentiment stats failed:', error)
    }
  }, [assetId])

  useEffect(() => {
    loadAsset()
    loadWatchlistStatus()
  }, [loadAsset, loadWatchlistStatus])

  useEffect(() => {
    loadPriceHistory()
  }, [loadPriceHistory])

  useEffect(() => {
    loadComments()
    loadSentimentStats()
  }, [loadComments, loadSentimentStats])

  const handleToggleWatchlist = async () => {
    if (!isAuthenticated) {
      message.warning('请先登录后再添加自选')
      navigate('/login')
      return
    }

    try {
      await watchlistService.toggleWatchlist(assetId)
      setInWatchlist(!inWatchlist)
      message.success(inWatchlist ? '已从自选移除' : '已添加到自选')
    } catch (error) {
      console.error('Toggle watchlist failed:', error)
      message.error('操作失败')
    }
  }

  const handleCreateAlert = () => {
    if (!isAuthenticated) {
      message.warning('请先登录后再创建提醒')
      navigate('/login')
      return
    }
    setAlertFormVisible(true)
  }

  const handleCommentSuccess = (comment: CommentWithUser) => {
    setComments(prev => [comment, ...prev])
    loadSentimentStats()
  }

  const handleTimeRangeChange = (range: TimeRange) => {
    setSelectedTimeRange(range)
  }

  if (loading || !asset) {
    return <Loading text="加载资产详情..." />
  }

  const isPositive = (asset.change24h ?? 0) >= 0
  const basicAsset: Asset = asset

  const sentimentColors = {
    positive: '#52c41a',
    neutral: '#8c8c8c',
    negative: '#ff4d4f'
  }

  const tabItems = [
    {
      key: 'overview',
      label: '概览',
      children: (
        <Space direction="vertical" size={24} style={{ width: '100%' }}>
          <Card>
            <Descriptions
              title="资产信息"
              bordered
              column={{ xs: 1, sm: 2, md: 3 }}
              size="middle"
            >
              <Descriptions.Item label="资产类型">
                <Tag color={ASSET_TYPE_COLORS[asset.type]}>
                  {ASSET_TYPE_LABELS[asset.type]}
                </Tag>
              </Descriptions.Item>
              <Descriptions.Item label="市值">
                <NumberDisplay value={asset.marketCap} type="price" prefix="$" />
              </Descriptions.Item>
              <Descriptions.Item label="24h成交量">
                {formatVolume(asset.volume24h)}
              </Descriptions.Item>
              <Descriptions.Item label="创建时间">
                {formatDate(asset.createdAt)}
              </Descriptions.Item>
              <Descriptions.Item label="更新时间">
                {formatDate(asset.updatedAt)}
              </Descriptions.Item>
              {asset.description && (
                <Descriptions.Item label="描述" span={3}>
                  {asset.description}
                </Descriptions.Item>
              )}
            </Descriptions>
          </Card>

          {sentimentStats && (
            <Card title="市场情绪">
              <Row gutter={[16, 16]}>
                <Col xs={24} sm={8}>
                  <div style={{ textAlign: 'center', padding: 16 }}>
                    <div style={{ fontSize: 32, fontWeight: 'bold', color: sentimentColors.positive }}>
                      {sentimentStats.positive}
                    </div>
                    <Text type="secondary">看涨</Text>
                  </div>
                </Col>
                <Col xs={24} sm={8}>
                  <div style={{ textAlign: 'center', padding: 16 }}>
                    <div style={{ fontSize: 32, fontWeight: 'bold', color: sentimentColors.neutral }}>
                      {sentimentStats.neutral}
                    </div>
                    <Text type="secondary">中性</Text>
                  </div>
                </Col>
                <Col xs={24} sm={8}>
                  <div style={{ textAlign: 'center', padding: 16 }}>
                    <div style={{ fontSize: 32, fontWeight: 'bold', color: sentimentColors.negative }}>
                      {sentimentStats.negative}
                    </div>
                    <Text type="secondary">看跌</Text>
                  </div>
                </Col>
              </Row>
              <div style={{ marginTop: 16, textAlign: 'center' }}>
                <Text type="secondary">
                  情绪评分: <strong style={{ color: sentimentStats.sentimentScore >= 0 ? sentimentColors.positive : sentimentColors.negative }}>
                    {sentimentStats.sentimentScore >= 0 ? '+' : ''}{sentimentStats.sentimentScore.toFixed(2)}
                  </strong>
                  <span style={{ marginLeft: 8, fontSize: 12 }}>
                    (共 {sentimentStats.total} 条评论)
                  </span>
                </Text>
              </div>
            </Card>
          )}

          <Card
            title={
              <Space>
                <span>最新评论</span>
                <Tag>{comments.length}</Tag>
              </Space>
            }
            extra={
              <Button type="text" onClick={() => setActiveTab('comments')}>
                查看全部
              </Button>
            }
          >
            {comments.length > 0 ? (
              <CommentList
                comments={comments.slice(0, 3)}
                loading={false}
                showActions={false}
                pagination={false}
              />
            ) : (
              <EmptyState
                title="暂无评论"
                description="成为第一个发表观点的人"
              />
            )}
          </Card>
        </Space>
      )
    },
    {
      key: 'comments',
      label: `评论 (${comments.length})`,
      children: (
        <Space direction="vertical" size={16} style={{ width: '100%' }}>
          <CommentForm
            asset={basicAsset}
            onSuccess={handleCommentSuccess}
          />
          <CommentList
            comments={comments}
            loading={false}
            onRefresh={loadComments}
            showActions={true}
            pagination={{ pageSize: 10, showSizeChanger: true, showTotal: (total) => `共 ${total} 条评论` }}
          />
        </Space>
      )
    }
  ]

  return (
    <div>
      <Button
        type="text"
        icon={<ArrowLeftOutlined />}
        onClick={() => navigate(-1)}
        style={{ marginBottom: 16 }}
      >
        返回
      </Button>

      <Card style={{ marginBottom: 16 }}>
        <Row gutter={[24, 24]} align="middle">
          <Col xs={24} md={16}>
            <Space align="center" size={16}>
              <div
                style={{
                  width: 64,
                  height: 64,
                  borderRadius: '50%',
                  backgroundColor: `${ASSET_TYPE_COLORS[asset.type]}20`,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: ASSET_TYPE_COLORS[asset.type],
                  fontWeight: 'bold',
                  fontSize: 24
                }}
              >
                {asset.imageUrl ? (
                  <img src={asset.imageUrl} alt={asset.symbol} style={{ width: 52, height: 52, borderRadius: '50%' }} />
                ) : (
                  formatSymbol(asset.symbol).charAt(0)
                )}
              </div>
              <div>
                <Space align="center" size={8}>
                  <Title level={2} style={{ margin: 0 }}>
                    {formatSymbol(asset.symbol)}
                  </Title>
                  <Tag color={ASSET_TYPE_COLORS[asset.type]} style={{ fontSize: 14, padding: '4px 12px' }}>
                    {ASSET_TYPE_LABELS[asset.type]}
                  </Tag>
                </Space>
                <Text type="secondary" style={{ fontSize: 16 }}>
                  {asset.name}
                </Text>
              </div>
            </Space>
          </Col>
          <Col xs={24} md={8} style={{ textAlign: 'right' }}>
            <Space direction="vertical" size={0} style={{ alignItems: 'flex-end' }}>
              <div style={{ fontSize: 36, fontWeight: 'bold' }}>
                <NumberDisplay value={asset.currentPrice} type="price" prefix="$" />
              </div>
              <Space align="center" size={8}>
                {isPositive ? (
                  <RiseOutlined style={{ color: PRICE_CHANGE_COLORS.up, fontSize: 18 }} />
                ) : (
                  <FallOutlined style={{ color: PRICE_CHANGE_COLORS.down, fontSize: 18 }} />
                )}
                <NumberDisplay value={asset.change24h} type="change" style={{ fontSize: 18, fontWeight: 500 }} />
              </Space>
            </Space>
          </Col>
        </Row>

        <Divider style={{ margin: '16px 0' }} />

        <Row gutter={[16, 16]} style={{ marginBottom: 16 }}>
          <Col xs={12} sm={8} md={4}>
            <div>
              <Text type="secondary" style={{ fontSize: 12 }}>市值</Text>
              <div style={{ fontSize: 16, fontWeight: 500, marginTop: 4 }}>
                {formatMarketCap(asset.marketCap)}
              </div>
            </div>
          </Col>
          <Col xs={12} sm={8} md={4}>
            <div>
              <Text type="secondary" style={{ fontSize: 12 }}>24h成交量</Text>
              <div style={{ fontSize: 16, fontWeight: 500, marginTop: 4 }}>
                {formatVolume(asset.volume24h)}
              </div>
            </div>
          </Col>
        </Row>

        <Space wrap>
          <Button
            type={inWatchlist ? 'primary' : 'default'}
            icon={inWatchlist ? <StarFilled /> : <StarOutlined />}
            onClick={handleToggleWatchlist}
            style={{ color: inWatchlist ? '#faad14' : undefined }}
          >
            {inWatchlist ? '已添加自选' : '添加自选'}
          </Button>
          <Button
            icon={<BellOutlined />}
            onClick={handleCreateAlert}
          >
            设置价格提醒
          </Button>
        </Space>
      </Card>

      <PriceChart
        data={priceHistory}
        loading={loadingHistory}
        timeRange={selectedTimeRange}
        onTimeRangeChange={handleTimeRangeChange}
        assetName={`${formatSymbol(asset.symbol)} ${asset.name}`}
        height={450}
        showTimeRangeSelector={true}
      />

      <Card style={{ marginTop: 16, padding: 0 }} bodyStyle={{ padding: 0 }}>
        <Tabs
          activeKey={activeTab}
          onChange={setActiveTab}
          items={tabItems}
          style={{ padding: '0 24px' }}
        />
      </Card>

      <AlertForm
        visible={alertFormVisible}
        onCancel={() => setAlertFormVisible(false)}
        onSuccess={() => {
          setAlertFormVisible(false)
          message.success('提醒创建成功')
        }}
        defaultAssetId={asset.id}
        defaultAsset={basicAsset}
      />
    </div>
  )
}

export default AssetDetailPage
