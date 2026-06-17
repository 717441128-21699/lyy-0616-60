import React from 'react'
import { Card, Tag, Space, Typography } from 'antd'
import { StarOutlined, StarFilled, RiseOutlined, FallOutlined } from '@ant-design/icons'
import NumberDisplay from '../Common/NumberDisplay'
import { ASSET_TYPE_LABELS, ASSET_TYPE_COLORS } from '../../utils/constants'
import { formatSymbol, formatMarketCap, formatVolume, truncateText } from '../../utils/format'
import type { Asset } from '../../types'
import type { ReactNode } from 'react'

const { Text, Title } = Typography

export interface AssetCardProps {
  asset: Asset
  onViewDetail?: (asset: Asset) => void
  onToggleWatchlist?: (assetId: number, isWatched: boolean) => void
  isWatched?: boolean
  actions?: ReactNode[]
  style?: React.CSSProperties
  className?: string
}

const AssetCard: React.FC<AssetCardProps> = ({
  asset,
  onViewDetail,
  onToggleWatchlist,
  isWatched = false,
  actions,
  style,
  className
}) => {
  const handleWatchlistClick = (e: React.MouseEvent) => {
    e.stopPropagation()
    if (onToggleWatchlist) {
      onToggleWatchlist(asset.id, isWatched)
    }
  }

  const handleClick = () => {
    if (onViewDetail) {
      onViewDetail(asset)
    }
  }

  const defaultActions = [
    <span key="watchlist" onClick={handleWatchlistClick} style={{ cursor: 'pointer', color: isWatched ? '#faad14' : 'inherit' }}>
      {isWatched ? <StarFilled /> : <StarOutlined />}
    </span>
  ]

  const cardActions = actions || defaultActions

  return (
    <Card
      hoverable
      onClick={handleClick}
      actions={cardActions}
      style={{
        borderRadius: 12,
        transition: 'all 0.3s',
        ...style
      }}
      className={className}
    >
      <Space direction="vertical" size={12} style={{ width: '100%' }}>
        <Space style={{ width: '100%', justifyContent: 'space-between' }}>
          <Space align="center">
            <div
              style={{
                width: 40,
                height: 40,
                borderRadius: '50%',
                backgroundColor: `${ASSET_TYPE_COLORS[asset.type]}20`,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: 20
              }}
            >
              {asset.imageUrl ? (
                <img
                  src={asset.imageUrl}
                  alt={asset.symbol}
                  style={{ width: 32, height: 32, borderRadius: '50%', objectFit: 'cover' }}
                />
              ) : (
                <span style={{ color: ASSET_TYPE_COLORS[asset.type], fontWeight: 'bold' }}>
                  {formatSymbol(asset.symbol).charAt(0)}
                </span>
              )}
            </div>
            <div>
              <Title level={5} style={{ margin: 0 }}>
                {formatSymbol(asset.symbol)}
              </Title>
              <Text type="secondary" style={{ fontSize: 12 }}>
                {truncateText(asset.name, 15)}
              </Text>
            </div>
          </Space>
          <Tag color={ASSET_TYPE_COLORS[asset.type]} style={{ margin: 0 }}>
            {ASSET_TYPE_LABELS[asset.type]}
          </Tag>
        </Space>

        <div>
          <NumberDisplay
            value={asset.currentPrice}
            type="price"
            prefix="$"
            style={{ fontSize: 24, fontWeight: 'bold' }}
          />
        </div>

        <Space style={{ width: '100%', justifyContent: 'space-between' }}>
          <Space align="center">
            {asset.change24h !== null && asset.change24h !== undefined && (
              <>
                {asset.change24h >= 0 ? (
                  <RiseOutlined style={{ color: '#52c41a' }} />
                ) : (
                  <FallOutlined style={{ color: '#ff4d4f' }} />
                )}
                <NumberDisplay value={asset.change24h} type="change" style={{ fontSize: 14 }} />
              </>
            )}
          </Space>
        </Space>

        <Space style={{ width: '100%', justifyContent: 'space-between' }} size={16}>
          <div>
            <Text type="secondary" style={{ fontSize: 12 }}>
              市值
            </Text>
            <div>
              <Text style={{ fontSize: 14, fontWeight: 500 }}>
                {formatMarketCap(asset.marketCap)}
              </Text>
            </div>
          </div>
          <div style={{ textAlign: 'right' }}>
            <Text type="secondary" style={{ fontSize: 12 }}>
              24h成交量
            </Text>
            <div>
              <Text style={{ fontSize: 14, fontWeight: 500 }}>
                {formatVolume(asset.volume24h)}
              </Text>
            </div>
          </div>
        </Space>
      </Space>
    </Card>
  )
}

export default AssetCard
