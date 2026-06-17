import React, { useEffect, useState, useCallback } from 'react'
import { Row, Col, Card, List, Tag, Button, Space, Typography, message } from 'antd'
import { RiseOutlined, FallOutlined, StarOutlined, BellOutlined, ArrowRightOutlined } from '@ant-design/icons'
import { useNavigate } from 'react-router-dom'
import { AssetCard, NumberDisplay, Loading, EmptyState } from '../components'
import marketService from '../services/marketService'
import watchlistService from '../services/watchlistService'
import useAuthStore from '../store/authStore'
import { ASSET_TYPE_LABELS, ASSET_TYPE_COLORS, PRICE_CHANGE_COLORS } from '../utils/constants'
import { formatSymbol, truncateText } from '../utils/format'
import type { Asset, MarketIndex, WatchlistWithAsset } from '../types'

const { Title, Text } = Typography

interface MarketIndexCardProps {
  index: MarketIndex
}

const MarketIndexCard: React.FC<MarketIndexCardProps> = ({ index }) => {
  const isPositive = index.changePercent >= 0
  return (
    <Card className="card-hover" style={{ height: '100%' }}>
      <Space direction="vertical" size={8} style={{ width: '100%' }}>
        <Text type="secondary" style={{ fontSize: 12 }}>{index.name}</Text>
        <Title level={4} style={{ margin: 0 }}>{index.value.toLocaleString()}</Title>
        <Space align="center">
          {isPositive ? (
            <RiseOutlined style={{ color: PRICE_CHANGE_COLORS.up }} />
          ) : (
            <FallOutlined style={{ color: PRICE_CHANGE_COLORS.down }} />
          )}
          <NumberDisplay value={index.changePercent} type="change" />
          <Text type="secondary" style={{ fontSize: 12 }}>
            {isPositive ? '+' : ''}{index.change.toFixed(2)}
          </Text>
        </Space>
      </Space>
    </Card>
  )
}

const HomePage: React.FC = () => {
  const navigate = useNavigate()
  const { isAuthenticated } = useAuthStore()
  
  const [marketIndices, setMarketIndices] = useState<MarketIndex[]>([])
  const [gainers, setGainers] = useState<Asset[]>([])
  const [losers, setLosers] = useState<Asset[]>([])
  const [trending, setTrending] = useState<Asset[]>([])
  const [watchlist, setWatchlist] = useState<WatchlistWithAsset[]>([])
  const [watchlistIds, setWatchlistIds] = useState<Set<number>>(new Set())
  const [loading, setLoading] = useState(true)

  const loadData = useCallback(async () => {
    setLoading(true)
    try {
      const [indicesRes, gainersRes, losersRes, trendingRes] = await Promise.all([
        marketService.getMarketIndices(),
        marketService.getGainers(5),
        marketService.getLosers(5),
        marketService.getTrending(6)
      ])
      
      setMarketIndices(indicesRes)
      setGainers(gainersRes)
      setLosers(losersRes)
      setTrending(trendingRes)

      if (isAuthenticated) {
        const watchlistRes = await watchlistService.getWatchlist({ limit: 6 })
        setWatchlist(watchlistRes.data)
        const ids = new Set(watchlistRes.data.map(w => w.assetId))
        setWatchlistIds(ids)
      }
    } catch (error) {
      console.error('Load data failed:', error)
      message.error('加载数据失败')
    } finally {
      setLoading(false)
    }
  }, [isAuthenticated])

  useEffect(() => {
    loadData()
  }, [loadData])

  const handleToggleWatchlist = async (assetId: number, isWatched: boolean) => {
    if (!isAuthenticated) {
      message.warning('请先登录后再添加自选')
      navigate('/login')
      return
    }

    try {
      await watchlistService.toggleWatchlist(assetId)
      message.success(isWatched ? '已从自选移除' : '已添加到自选')
      
      if (isWatched) {
        setWatchlistIds(prev => {
          const next = new Set(prev)
          next.delete(assetId)
          return next
        })
        setWatchlist(prev => prev.filter(w => w.assetId !== assetId))
      } else {
        setWatchlistIds(prev => new Set(prev).add(assetId))
        loadData()
      }
    } catch (error) {
      console.error('Toggle watchlist failed:', error)
      message.error('操作失败')
    }
  }

  const handleViewDetail = (asset: Asset) => {
    navigate(`/asset/${asset.id}`)
  }

  const renderAssetRow = (asset: Asset) => {
    const isPositive = (asset.change24h ?? 0) >= 0
    return (
      <List.Item
        key={asset.id}
        style={{ padding: '12px 0', borderBottom: '1px solid #f0f0f0', cursor: 'pointer' }}
        onClick={() => handleViewDetail(asset)}
      >
        <Space style={{ width: '100%', justifyContent: 'space-between' }}>
          <Space align="center">
            <div
              style={{
                width: 36,
                height: 36,
                borderRadius: '50%',
                backgroundColor: `${ASSET_TYPE_COLORS[asset.type]}20`,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: ASSET_TYPE_COLORS[asset.type],
                fontWeight: 'bold',
                fontSize: 14
              }}
            >
              {asset.imageUrl ? (
                <img src={asset.imageUrl} alt={asset.symbol} style={{ width: 28, height: 28, borderRadius: '50%' }} />
              ) : (
                formatSymbol(asset.symbol).charAt(0)
              )}
            </div>
            <div>
              <Space align="center">
                <Text strong>{formatSymbol(asset.symbol)}</Text>
                <Tag color={ASSET_TYPE_COLORS[asset.type]} style={{ margin: 0, fontSize: 10 }}>
                  {ASSET_TYPE_LABELS[asset.type]}
                </Tag>
              </Space>
              <Text type="secondary" style={{ fontSize: 12 }}>
                {truncateText(asset.name, 12)}
              </Text>
            </div>
          </Space>
          <Space direction="vertical" size={0} style={{ alignItems: 'flex-end' }}>
            <NumberDisplay value={asset.currentPrice} type="price" prefix="$" style={{ fontWeight: 500 }} />
            <Space align="center" size={4}>
              {isPositive ? (
                <RiseOutlined style={{ color: PRICE_CHANGE_COLORS.up, fontSize: 12 }} />
              ) : (
                <FallOutlined style={{ color: PRICE_CHANGE_COLORS.down, fontSize: 12 }} />
              )}
              <NumberDisplay value={asset.change24h} type="change" style={{ fontSize: 12 }} />
            </Space>
          </Space>
        </Space>
      </List.Item>
    )
  }

  if (loading) {
    return <Loading text="加载市场数据..." />
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">市场概览</h1>
        <p className="page-description">实时追踪全球主要市场指数和热门资产表现</p>
      </div>

      <Row gutter={[16, 16]} style={{ marginBottom: 24 }}>
        {marketIndices.slice(0, 4).map((index) => (
          <Col xs={12} sm={12} md={6} key={index.symbol}>
            <MarketIndexCard index={index} />
          </Col>
        ))}
      </Row>

      <Row gutter={[16, 16]} style={{ marginBottom: 24 }}>
        <Col xs={24} md={12}>
          <Card
            title={
              <Space>
                <RiseOutlined style={{ color: PRICE_CHANGE_COLORS.up }} />
                <span>涨幅榜</span>
              </Space>
            }
            extra={
              <Button type="text" onClick={() => navigate('/market?sort=change24h&order=desc')}>
                查看更多 <ArrowRightOutlined />
              </Button>
            }
            style={{ height: '100%' }}
          >
            {gainers.length > 0 ? (
              <List
                dataSource={gainers}
                renderItem={renderAssetRow}
                style={{ padding: 0 }}
              />
            ) : (
              <EmptyState title="暂无数据" description="" />
            )}
          </Card>
        </Col>

        <Col xs={24} md={12}>
          <Card
            title={
              <Space>
                <FallOutlined style={{ color: PRICE_CHANGE_COLORS.down }} />
                <span>跌幅榜</span>
              </Space>
            }
            extra={
              <Button type="text" onClick={() => navigate('/market?sort=change24h&order=asc')}>
                查看更多 <ArrowRightOutlined />
              </Button>
            }
            style={{ height: '100%' }}
          >
            {losers.length > 0 ? (
              <List
                dataSource={losers}
                renderItem={renderAssetRow}
                style={{ padding: 0 }}
              />
            ) : (
              <EmptyState title="暂无数据" description="" />
            )}
          </Card>
        </Col>
      </Row>

      {isAuthenticated && (
        <Card
          title={
            <Space>
              <StarOutlined style={{ color: '#faad14' }} />
              <span>我的自选</span>
            </Space>
          }
          extra={
            <Button type="text" onClick={() => navigate('/watchlist')}>
              管理自选 <ArrowRightOutlined />
            </Button>
          }
          style={{ marginBottom: 24 }}
        >
          {watchlist.length > 0 ? (
            <Row gutter={[16, 16]}>
              {watchlist.slice(0, 4).map((item) => (
                <Col xs={24} sm={12} lg={6} key={item.id}>
                  <AssetCard
                    asset={item.asset}
                    onViewDetail={handleViewDetail}
                    onToggleWatchlist={handleToggleWatchlist}
                    isWatched={watchlistIds.has(item.assetId)}
                  />
                </Col>
              ))}
            </Row>
          ) : (
            <EmptyState
              title="暂无自选"
              description="添加您关注的资产到自选列表，实时追踪价格变动"
              actionText="去行情页添加"
              onAction={() => navigate('/market')}
            />
          )}
        </Card>
      )}

      <Card
        title={
          <Space>
            <BellOutlined style={{ color: '#1890ff' }} />
            <span>热门资产</span>
          </Space>
        }
        extra={
          <Button type="text" onClick={() => navigate('/market')}>
            查看全部 <ArrowRightOutlined />
          </Button>
        }
      >
        <Row gutter={[16, 16]}>
          {trending.slice(0, 6).map((asset) => (
            <Col xs={24} sm={12} lg={8} xl={4} key={asset.id}>
              <AssetCard
                asset={asset}
                onViewDetail={handleViewDetail}
                onToggleWatchlist={handleToggleWatchlist}
                isWatched={watchlistIds.has(asset.id)}
              />
            </Col>
          ))}
        </Row>
      </Card>
    </div>
  )
}

export default HomePage
