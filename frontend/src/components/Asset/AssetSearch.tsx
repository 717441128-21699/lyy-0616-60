import React, { useState, useEffect, useCallback } from 'react'
import { Input, Select, Button, Space, Card, List, Avatar, Tag } from 'antd'
import { SearchOutlined, RiseOutlined, FallOutlined, CloseOutlined } from '@ant-design/icons'
import NumberDisplay from '../Common/NumberDisplay'
import { ASSET_TYPE_LABELS, ASSET_TYPE_COLORS, DEBOUNCE_DELAY } from '../../utils/constants'
import { formatSymbol, truncateText, formatMarketCap } from '../../utils/format'
import assetService from '../../services/assetService'
import type { Asset, AssetType, SearchAssetParams, PaginationParams } from '../../types'

const { Search } = Input

export interface AssetSearchProps {
  value?: string
  onChange?: (value: string) => void
  onSelect?: (asset: Asset) => void
  placeholder?: string
  showTypeFilter?: boolean
  showRecentSearches?: boolean
  maxResults?: number
  style?: React.CSSProperties
  className?: string
}

const recentSearchesKey = 'recent_asset_searches'

const AssetSearch: React.FC<AssetSearchProps> = ({
  value: controlledValue,
  onChange,
  onSelect,
  placeholder = '搜索资产代码或名称...',
  showTypeFilter = true,
  showRecentSearches = true,
  maxResults = 10,
  style,
  className
}) => {
  const [internalValue, setInternalValue] = useState('')
  const [typeFilter, setTypeFilter] = useState<AssetType | 'all'>('all')
  const [results, setResults] = useState<Asset[]>([])
  const [loading, setLoading] = useState(false)
  const [showDropdown, setShowDropdown] = useState(false)
  const [recentSearches, setRecentSearches] = useState<Asset[]>([])

  const value = controlledValue !== undefined ? controlledValue : internalValue

  useEffect(() => {
    try {
      const stored = localStorage.getItem(recentSearchesKey)
      if (stored) {
        setRecentSearches(JSON.parse(stored))
      }
    } catch (e) {
      console.error('Failed to load recent searches:', e)
    }
  }, [])

  const saveToRecentSearches = (asset: Asset) => {
    try {
      const updated = [asset, ...recentSearches.filter((s) => s.id !== asset.id)].slice(0, 5)
      setRecentSearches(updated)
      localStorage.setItem(recentSearchesKey, JSON.stringify(updated))
    } catch (e) {
      console.error('Failed to save recent search:', e)
    }
  }

  const clearRecentSearches = () => {
    setRecentSearches([])
    localStorage.removeItem(recentSearchesKey)
  }

  const searchAssets = useCallback(
    async (query: string, type: AssetType | 'all') => {
      if (!query.trim()) {
        setResults([])
        return
      }

      setLoading(true)
      try {
        const params: SearchAssetParams & PaginationParams = {
        query: query.trim(),
        limit: maxResults
      }

        if (type !== 'all') {
          params.type = type
        }

        const response = await assetService.searchAssets(params)
        setResults(response.assets || response.data || response.items || [])
      } catch (error) {
        console.error('Search failed:', error)
        setResults([])
      } finally {
        setLoading(false)
      }
    },
    [maxResults]
  )

  useEffect(() => {
    const timer = setTimeout(() => {
      if (value) {
        searchAssets(value, typeFilter)
        setShowDropdown(true)
      } else {
        setResults([])
        setShowDropdown(showRecentSearches && recentSearches.length > 0)
      }
    }, DEBOUNCE_DELAY)

    return () => clearTimeout(timer)
  }, [value, typeFilter, searchAssets, showRecentSearches, recentSearches.length])

  const handleSearch = (searchValue: string) => {
    if (onChange) {
      onChange(searchValue)
    }
    setInternalValue(searchValue)
    if (searchValue) {
      searchAssets(searchValue, typeFilter)
      setShowDropdown(true)
    } else {
      setResults([])
      setShowDropdown(showRecentSearches && recentSearches.length > 0)
    }
  }

  const handleTypeChange = (type: AssetType | 'all') => {
    setTypeFilter(type)
    if (value) {
      searchAssets(value, type)
    }
  }

  const handleSelect = (asset: Asset) => {
    if (onSelect) {
      onSelect(asset)
    }
    saveToRecentSearches(asset)
    setInternalValue('')
    if (onChange) {
      onChange('')
    }
    setShowDropdown(false)
  }

  const handleClear = () => {
    setInternalValue('')
    if (onChange) {
      onChange('')
    }
    setResults([])
    setShowDropdown(showRecentSearches && recentSearches.length > 0)
  }

  const handleBlur = () => {
    setTimeout(() => {
      setShowDropdown(false)
    }, 200)
  }

  const handleFocus = () => {
    if (value || (showRecentSearches && recentSearches.length > 0)) {
      setShowDropdown(true)
    }
  }

  const typeOptions = [
    { label: '全部', value: 'all' as const },
    { label: ASSET_TYPE_LABELS.stock, value: 'stock' as AssetType },
    { label: ASSET_TYPE_LABELS.crypto, value: 'crypto' as AssetType },
    { label: ASSET_TYPE_LABELS.forex, value: 'forex' as AssetType },
    { label: ASSET_TYPE_LABELS.commodity, value: 'commodity' as AssetType }
  ]

  const displayItems = value ? results : recentSearches
  const isRecent = !value && showRecentSearches && recentSearches.length > 0

  return (
    <div style={{ position: 'relative', ...style }} className={className}>
      <Space.Compact style={{ width: '100%' }}>
        {showTypeFilter && (
          <Select
            value={typeFilter}
            onChange={handleTypeChange}
            options={typeOptions}
            style={{ width: 120 }}
            size="large"
          />
        )}
        <Search
          value={value}
          onChange={(e) => {
            if (onChange) {
              onChange(e.target.value)
            }
            setInternalValue(e.target.value)
          }}
          onSearch={handleSearch}
          onFocus={handleFocus}
          onBlur={handleBlur}
          placeholder={placeholder}
          allowClear
          onClear={handleClear}
          enterButton={<Button type="primary" icon={<SearchOutlined />} />}
          size="large"
          loading={loading}
          style={{ flex: 1 }}
        />
      </Space.Compact>

      {showDropdown && (displayItems.length > 0 || loading) && (
        <Card
          style={{
            position: 'absolute',
            top: '100%',
            left: 0,
            right: 0,
            marginTop: 8,
            zIndex: 1000,
            borderRadius: 8,
            boxShadow: '0 4px 12px rgba(0, 0, 0, 0.15)'
          }}
          bodyStyle={{ padding: '8px 0' }}
        >
          {loading ? (
            <div style={{ padding: '20px', textAlign: 'center', color: '#999' }}>
              搜索中...
            </div>
          ) : isRecent ? (
            <>
              <div
                style={{
                  padding: '8px 16px',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  fontSize: 12,
                  color: '#999'
                }}
              >
                <span>最近搜索</span>
                <Button
                  type="text"
                  size="small"
                  icon={<CloseOutlined />}
                  onClick={clearRecentSearches}
                >
                  清除
                </Button>
              </div>
              <List
                dataSource={displayItems}
                renderItem={(asset) => (
                  <List.Item
                    style={{ cursor: 'pointer', padding: '12px 16px' }}
                    onClick={() => handleSelect(asset)}
                  >
                    <List.Item.Meta
                      avatar={
                        <Avatar
                          style={{
                            backgroundColor: `${ASSET_TYPE_COLORS[asset.type]}20`,
                            color: ASSET_TYPE_COLORS[asset.type]
                          }}
                        >
                          {formatSymbol(asset.symbol).charAt(0)}
                        </Avatar>
                      }
                      title={
                        <Space>
                          <span style={{ fontWeight: 500 }}>{formatSymbol(asset.symbol)}</span>
                          <Tag color={ASSET_TYPE_COLORS[asset.type]}>
                            {ASSET_TYPE_LABELS[asset.type]}
                          </Tag>
                        </Space>
                      }
                      description={truncateText(asset.name, 30)}
                    />
                    <div style={{ textAlign: 'right' }}>
                      <div style={{ fontWeight: 500 }}>${formatSymbol(asset.currentPrice.toFixed(2))}</div>
                      <div style={{ fontSize: 12 }}>
                        {asset.change24h !== null && asset.change24h !== undefined && (
                          <NumberDisplay value={asset.change24h} type="change" />
                        )}
                      </div>
                    </div>
                  </List.Item>
                )}
              />
            </>
          ) : (
            <List
              dataSource={displayItems.slice(0, maxResults)}
              locale={{ emptyText: '未找到相关资产' }}
              renderItem={(asset) => (
                <List.Item
                  style={{ cursor: 'pointer', padding: '12px 16px' }}
                  onClick={() => handleSelect(asset)}
                >
                  <List.Item.Meta
                    avatar={
                      <Avatar
                        style={{
                          backgroundColor: `${ASSET_TYPE_COLORS[asset.type]}20`,
                          color: ASSET_TYPE_COLORS[asset.type]
                        }}
                      >
                        {asset.imageUrl ? (
                          <img src={asset.imageUrl} alt={asset.symbol} />
                        ) : (
                          formatSymbol(asset.symbol).charAt(0)
                        )}
                      </Avatar>
                    }
                    title={
                      <Space>
                        <span style={{ fontWeight: 500 }}>{formatSymbol(asset.symbol)}</span>
                        <Tag color={ASSET_TYPE_COLORS[asset.type]}>
                          {ASSET_TYPE_LABELS[asset.type]}
                        </Tag>
                      </Space>
                    }
                    description={
                      <Space direction="vertical" size={0}>
                        <span>{truncateText(asset.name, 30)}</span>
                        <span style={{ fontSize: 12, color: '#999' }}>
                          市值: {formatMarketCap(asset.marketCap)}
                        </span>
                      </Space>
                    }
                  />
                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontWeight: 500 }}>${formatSymbol(asset.currentPrice.toFixed(2))}</div>
                    <div style={{ fontSize: 12, display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 4 }}>
                      {asset.change24h !== null && asset.change24h !== undefined && (
                        <>
                          {asset.change24h >= 0 ? (
                            <RiseOutlined style={{ color: '#52c41a' }} />
                          ) : (
                            <FallOutlined style={{ color: '#ff4d4f' }} />
                          )}
                          <NumberDisplay value={asset.change24h} type="change" />
                        </>
                      )}
                    </div>
                  </div>
                </List.Item>
              )}
            />
          )}
        </Card>
      )}
    </div>
  )
}

export default AssetSearch
