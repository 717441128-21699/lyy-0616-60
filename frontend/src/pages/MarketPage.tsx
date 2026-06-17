import React, { useEffect, useState, useCallback } from 'react'
import { Row, Col, Card, Table, Tag, Button, Space, Typography, Select, InputNumber, message, Tooltip } from 'antd'
import { RiseOutlined, FallOutlined, StarOutlined, StarFilled, ReloadOutlined, FilterOutlined } from '@ant-design/icons'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { NumberDisplay, Loading, EmptyState, AssetSearch } from '../components'
import assetService from '../services/assetService'
import marketService from '../services/marketService'
import watchlistService from '../services/watchlistService'
import useAuthStore from '../store/authStore'
import { ASSET_TYPE_LABELS, ASSET_TYPE_COLORS, PRICE_CHANGE_COLORS, DEFAULT_PAGE_SIZE } from '../utils/constants'
import { formatSymbol, formatMarketCap, formatVolume, truncateText } from '../utils/format'
import type { Asset, AssetType, SearchAssetParams, PaginationResult } from '../types'
import type { TableProps } from 'antd/es/table'

const { Text } = Typography
const { Option } = Select

const MarketPage: React.FC = () => {
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const { isAuthenticated } = useAuthStore()

  const [assets, setAssets] = useState<Asset[]>([])
  const [loading, setLoading] = useState(false)
  const [watchlistIds, setWatchlistIds] = useState<Set<number>>(new Set())
  const [pagination, setPagination] = useState({
    current: 1,
    pageSize: DEFAULT_PAGE_SIZE,
    total: 0
  })

  const [filters, setFilters] = useState<SearchAssetParams>({
    query: searchParams.get('search') || '',
    type: searchParams.get('type') as AssetType | undefined,
    minPrice: searchParams.get('minPrice') ? Number(searchParams.get('minPrice')) : undefined,
    maxPrice: searchParams.get('maxPrice') ? Number(searchParams.get('maxPrice')) : undefined,
    sortBy: (searchParams.get('sort') as SearchAssetParams['sortBy']) || 'marketCap',
    sortOrder: (searchParams.get('order') as SearchAssetParams['sortOrder']) || 'desc'
  })

  const [showFilters, setShowFilters] = useState(false)

  const loadWatchlistIds = useCallback(async () => {
    if (!isAuthenticated) return
    try {
      const result = await watchlistService.getWatchlist({ limit: 1000 })
      const ids = new Set(result.data.map(w => w.assetId))
      setWatchlistIds(ids)
    } catch (error) {
      console.error('Load watchlist failed:', error)
    }
  }, [isAuthenticated])

  const loadAssets = useCallback(async () => {
    setLoading(true)
    try {
      const params: SearchAssetParams & { page: number; limit: number } = {
        ...filters,
        page: pagination.current,
        limit: pagination.pageSize
      }

      let result: PaginationResult<Asset>
      if (filters.query || filters.type || filters.minPrice !== undefined || filters.maxPrice !== undefined) {
        result = await assetService.searchAssets(params)
      } else if (filters.sortBy === 'change24h') {
        const data = filters.sortOrder === 'desc' 
          ? await marketService.getGainers(pagination.pageSize)
          : await marketService.getLosers(pagination.pageSize)
        result = {
          data,
          total: data.length,
          page: pagination.current,
          limit: pagination.pageSize,
          totalPages: 1
        }
      } else {
        result = await marketService.getByMarketCap(params)
      }

      const assetsData = result.data || result.assets || result.items || []
      setAssets(assetsData)
      setPagination(prev => ({
        ...prev,
        total: result.total || assetsData.length
      }))
    } catch (error) {
      console.error('Load assets failed:', error)
      message.error('加载资产列表失败')
    } finally {
      setLoading(false)
    }
  }, [filters, pagination.current, pagination.pageSize])

  useEffect(() => {
    loadAssets()
    loadWatchlistIds()
  }, [loadAssets, loadWatchlistIds])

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
      } else {
        setWatchlistIds(prev => new Set(prev).add(assetId))
      }
    } catch (error) {
      console.error('Toggle watchlist failed:', error)
      message.error('操作失败')
    }
  }

  const handleTypeChange = (value: AssetType | undefined) => {
    setFilters(prev => ({ ...prev, type: value }))
    setPagination(prev => ({ ...prev, current: 1 }))
    updateSearchParams({ ...filters, type: value, page: 1 })
  }

  const handlePriceRangeChange = (field: 'minPrice' | 'maxPrice', value: number | null) => {
    setFilters(prev => ({ ...prev, [field]: value ?? undefined }))
    setPagination(prev => ({ ...prev, current: 1 }))
  }

  const handleSortChange = (field: string, order: 'ascend' | 'descend' | null) => {
    if (!field || !order) return
    
    const sortBy = field as SearchAssetParams['sortBy']
    const sortOrder = order === 'ascend' ? 'asc' : 'desc'
    
    setFilters(prev => ({ ...prev, sortBy, sortOrder }))
    updateSearchParams({ ...filters, sort: sortBy, order: sortOrder })
  }

  const handlePageChange = (page: number, pageSize: number) => {
    setPagination(prev => ({ ...prev, current: page, pageSize }))
    updateSearchParams({ ...filters, page, limit: pageSize })
  }

  const updateSearchParams = (params: Record<string, unknown>) => {
    const newParams = new URLSearchParams()
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') {
        newParams.set(key, String(value))
      }
    })
    setSearchParams(newParams)
  }

  const handleReset = () => {
    setFilters({
      query: '',
      type: undefined,
      minPrice: undefined,
      maxPrice: undefined,
      sortBy: 'marketCap',
      sortOrder: 'desc'
    })
    setPagination(prev => ({ ...prev, current: 1 }))
    setSearchParams({})
  }

  const handleViewDetail = (asset: Asset) => {
    navigate(`/asset/${asset.id}`)
  }

  const handleAssetSelect = (asset: Asset) => {
    navigate(`/asset/${asset.id}`)
  }

  const columns: TableProps<Asset>['columns'] = [
    {
      title: '资产',
      dataIndex: 'symbol',
      key: 'symbol',
      width: 220,
      fixed: 'left',
      sorter: true,
      sortOrder: filters.sortBy === 'name' ? (filters.sortOrder === 'asc' ? 'ascend' : 'descend') : null,
      render: (_, record) => (
        <Space align="center" style={{ cursor: 'pointer' }} onClick={() => handleViewDetail(record)}>
          <div
            style={{
              width: 40,
              height: 40,
              borderRadius: '50%',
              backgroundColor: `${ASSET_TYPE_COLORS[record.type]}20`,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: ASSET_TYPE_COLORS[record.type],
              fontWeight: 'bold',
              fontSize: 16
            }}
          >
            {record.imageUrl ? (
              <img src={record.imageUrl} alt={record.symbol} style={{ width: 32, height: 32, borderRadius: '50%' }} />
            ) : (
              formatSymbol(record.symbol).charAt(0)
            )}
          </div>
          <div>
            <Space align="center">
              <Text strong style={{ fontSize: 15 }}>{formatSymbol(record.symbol)}</Text>
              <Tag color={ASSET_TYPE_COLORS[record.type]} style={{ margin: 0 }}>
                {ASSET_TYPE_LABELS[record.type]}
              </Tag>
            </Space>
            <Text type="secondary" style={{ fontSize: 12 }}>
              {truncateText(record.name, 20)}
            </Text>
          </div>
        </Space>
      )
    },
    {
      title: '当前价格',
      dataIndex: 'currentPrice',
      key: 'currentPrice',
      width: 140,
      sorter: true,
      sortOrder: filters.sortBy === 'price' ? (filters.sortOrder === 'asc' ? 'ascend' : 'descend') : null,
      align: 'right',
      render: (price) => (
        <div style={{ fontWeight: 500 }}>
          <NumberDisplay value={price} type="price" prefix="$" />
        </div>
      )
    },
    {
      title: '24h涨跌',
      dataIndex: 'change24h',
      key: 'change24h',
      width: 120,
      sorter: true,
      sortOrder: filters.sortBy === 'change24h' ? (filters.sortOrder === 'asc' ? 'ascend' : 'descend') : null,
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
      dataIndex: 'marketCap',
      key: 'marketCap',
      width: 140,
      sorter: true,
      sortOrder: filters.sortBy === 'marketCap' ? (filters.sortOrder === 'asc' ? 'ascend' : 'descend') : null,
      align: 'right',
      render: (value) => (
        <div style={{ fontWeight: 500 }}>
          {formatMarketCap(value)}
        </div>
      )
    },
    {
      title: '24h成交量',
      dataIndex: 'volume24h',
      key: 'volume24h',
      width: 140,
      align: 'right',
      render: (value) => formatVolume(value)
    },
    {
      title: '自选',
      key: 'watchlist',
      width: 80,
      fixed: 'right',
      align: 'center',
      render: (_, record) => {
        const isWatched = watchlistIds.has(record.id)
        return (
          <Tooltip title={isWatched ? '从自选移除' : '添加到自选'}>
            <span
              style={{
                cursor: 'pointer',
                fontSize: 20,
                color: isWatched ? '#faad14' : '#d9d9d9'
              }}
              onClick={(e) => {
                e.stopPropagation()
                handleToggleWatchlist(record.id, isWatched)
              }}
            >
              {isWatched ? <StarFilled /> : <StarOutlined />}
            </span>
          </Tooltip>
        )
      }
    }
  ]

  return (
    <div>
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 16 }}>
        <div>
          <h1 className="page-title">市场行情</h1>
          <p className="page-description">浏览所有资产的实时价格、涨跌幅和市场数据</p>
        </div>
        <Space>
          <Button
            icon={<FilterOutlined />}
            onClick={() => setShowFilters(!showFilters)}
            type={showFilters ? 'primary' : 'default'}
          >
            筛选
          </Button>
          <Button icon={<ReloadOutlined />} onClick={loadAssets}>
            刷新
          </Button>
        </Space>
      </div>

      <Card style={{ marginBottom: 16 }}>
        <Space direction="vertical" size={16} style={{ width: '100%' }}>
          <Row gutter={[16, 16]}>
            <Col xs={24} md={12}>
              <AssetSearch
                onSelect={handleAssetSelect}
                placeholder="搜索资产代码或名称..."
                showRecentSearches={true}
              />
            </Col>
            <Col xs={24} md={12}>
              <Space.Compact style={{ width: '100%' }}>
                <Select
                  placeholder="资产类型"
                  allowClear
                  value={filters.type}
                  onChange={handleTypeChange}
                  style={{ width: 150 }}
                  size="large"
                >
                  {Object.entries(ASSET_TYPE_LABELS).map(([value, label]) => (
                    <Option key={value} value={value}>{label}</Option>
                  ))}
                </Select>
                <Select
                  placeholder="排序方式"
                  value={`${filters.sortBy}-${filters.sortOrder}`}
                  onChange={(value) => {
                    const [sortBy, sortOrder] = value.split('-')
                    handleSortChange(sortBy, sortOrder === 'asc' ? 'ascend' : 'descend')
                  }}
                  style={{ flex: 1 }}
                  size="large"
                >
                  <Option value="marketCap-desc">市值从高到低</Option>
                  <Option value="marketCap-asc">市值从低到高</Option>
                  <Option value="change24h-desc">涨幅从高到低</Option>
                  <Option value="change24h-asc">跌幅从高到低</Option>
                  <Option value="price-desc">价格从高到低</Option>
                  <Option value="price-asc">价格从低到高</Option>
                  <Option value="name-asc">名称 A-Z</Option>
                  <Option value="name-desc">名称 Z-A</Option>
                </Select>
              </Space.Compact>
            </Col>
          </Row>

          {showFilters && (
            <Row gutter={[16, 16]}>
              <Col xs={24} sm={12} md={8}>
                <Text type="secondary" style={{ fontSize: 12, display: 'block', marginBottom: 4 }}>
                  最低价格 (USD)
                </Text>
                <InputNumber
                  style={{ width: '100%' }}
                  placeholder="最小值"
                  min={0}
                  step="any"
                  value={filters.minPrice}
                  onChange={(value) => handlePriceRangeChange('minPrice', value)}
                  size="large"
                  prefix="$"
                />
              </Col>
              <Col xs={24} sm={12} md={8}>
                <Text type="secondary" style={{ fontSize: 12, display: 'block', marginBottom: 4 }}>
                  最高价格 (USD)
                </Text>
                <InputNumber
                  style={{ width: '100%' }}
                  placeholder="最大值"
                  min={0}
                  step="any"
                  value={filters.maxPrice}
                  onChange={(value) => handlePriceRangeChange('maxPrice', value)}
                  size="large"
                  prefix="$"
                />
              </Col>
              <Col xs={24} md={8}>
                <Text type="secondary" style={{ fontSize: 12, display: 'block', marginBottom: 4 }}>
                  &nbsp;
                </Text>
                <Button onClick={handleReset} size="large" block>
                  重置筛选
                </Button>
              </Col>
            </Row>
          )}
        </Space>
      </Card>

      <Card>
        <Table<Asset>
          columns={columns}
          dataSource={assets}
          rowKey="id"
          loading={loading}
          scroll={{ x: 1000 }}
          pagination={{
            ...pagination,
            showSizeChanger: true,
            showQuickJumper: true,
            showTotal: (total) => `共 ${total} 个资产`,
            onChange: handlePageChange
          }}
          onChange={(_, __, sorter) => {
            if (Array.isArray(sorter)) return
            handleSortChange(sorter.field as string, sorter.order as 'ascend' | 'descend' | null)
          }}
          onRow={(record) => ({
            onClick: () => handleViewDetail(record),
            style: { cursor: 'pointer' }
          })}
          locale={{
            emptyText: loading ? <Loading text="加载中..." /> : <EmptyState title="暂无资产" description="没有找到符合条件的资产" />
          }}
        />
      </Card>
    </div>
  )
}

export default MarketPage
