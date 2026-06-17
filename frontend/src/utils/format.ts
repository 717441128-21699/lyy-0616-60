import dayjs from 'dayjs'
import relativeTime from 'dayjs/plugin/relativeTime'
import 'dayjs/locale/zh-cn'
import { PRICE_CHANGE_COLORS } from './constants'

dayjs.extend(relativeTime)
dayjs.locale('zh-cn')

export const formatPrice = (price: number | undefined | null, decimals: number = 2): string => {
  if (price === undefined || price === null || isNaN(price)) {
    return '--'
  }
  
  if (price >= 1) {
    return price.toLocaleString('zh-CN', {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals
    })
  }
  
  if (price >= 0.01) {
    return price.toFixed(4)
  }
  
  return price.toFixed(8)
}

export const formatPriceChange = (change: number | undefined | null): string => {
  if (change === undefined || change === null || isNaN(change)) {
    return '--'
  }
  
  const sign = change >= 0 ? '+' : ''
  return `${sign}${change.toFixed(2)}%`
}

export const getPriceChangeColor = (change: number | undefined | null): string => {
  if (change === undefined || change === null || isNaN(change)) {
    return PRICE_CHANGE_COLORS.neutral
  }
  
  if (change > 0) {
    return PRICE_CHANGE_COLORS.up
  }
  
  if (change < 0) {
    return PRICE_CHANGE_COLORS.down
  }
  
  return PRICE_CHANGE_COLORS.neutral
}

export const formatPercent = (value: number | undefined | null, decimals: number = 2): string => {
  if (value === undefined || value === null || isNaN(value)) {
    return '--'
  }
  
  return `${value.toFixed(decimals)}%`
}

export const formatLargeNumber = (num: number | undefined | null): string => {
  if (num === undefined || num === null || isNaN(num)) {
    return '--'
  }
  
  const absNum = Math.abs(num)
  
  if (absNum >= 1e12) {
    return `${(num / 1e12).toFixed(2)}T`
  }
  
  if (absNum >= 1e9) {
    return `${(num / 1e9).toFixed(2)}B`
  }
  
  if (absNum >= 1e6) {
    return `${(num / 1e6).toFixed(2)}M`
  }
  
  if (absNum >= 1e3) {
    return `${(num / 1e3).toFixed(2)}K`
  }
  
  return num.toFixed(2)
}

export const formatMarketCap = (marketCap: number | undefined | null): string => {
  if (marketCap === undefined || marketCap === null || isNaN(marketCap)) {
    return '--'
  }
  
  return `$${formatLargeNumber(marketCap)}`
}

export const formatVolume = (volume: number | undefined | null): string => {
  if (volume === undefined || volume === null || isNaN(volume)) {
    return '--'
  }
  
  return formatLargeNumber(volume)
}

export const formatDate = (date: Date | string | undefined | null, format: string = 'YYYY-MM-DD HH:mm:ss'): string => {
  if (!date) {
    return '--'
  }
  
  return dayjs(date).format(format)
}

export const formatRelativeTime = (date: Date | string | undefined | null): string => {
  if (!date) {
    return '--'
  }
  
  return dayjs(date).fromNow()
}

export const formatDateShort = (date: Date | string | undefined | null): string => {
  return formatDate(date, 'YYYY-MM-DD')
}

export const formatTime = (date: Date | string | undefined | null): string => {
  return formatDate(date, 'HH:mm:ss')
}

export const formatDateTimeShort = (date: Date | string | undefined | null): string => {
  return formatDate(date, 'MM-DD HH:mm')
}

export const formatProfitLoss = (value: number | undefined | null): string => {
  if (value === undefined || value === null || isNaN(value)) {
    return '--'
  }
  
  const sign = value >= 0 ? '+' : ''
  return `${sign}${formatPrice(value)}`
}

export const formatProfitLossPercent = (value: number | undefined | null): string => {
  if (value === undefined || value === null || isNaN(value)) {
    return '--'
  }
  
  const sign = value >= 0 ? '+' : ''
  return `${sign}${value.toFixed(2)}%`
}

export const formatQuantity = (quantity: number | undefined | null, decimals: number = 4): string => {
  if (quantity === undefined || quantity === null || isNaN(quantity)) {
    return '--'
  }
  
  return quantity.toLocaleString('zh-CN', {
    minimumFractionDigits: 0,
    maximumFractionDigits: decimals
  })
}

export const formatSymbol = (symbol: string | undefined | null): string => {
  if (!symbol) {
    return '--'
  }
  
  return symbol.toUpperCase()
}

export const truncateText = (text: string | undefined | null, maxLength: number): string => {
  if (!text) {
    return ''
  }
  
  if (text.length <= maxLength) {
    return text
  }
  
  return `${text.slice(0, maxLength)}...`
}

export const formatCurrency = (value: number | undefined | null, currency: string = 'USD'): string => {
  if (value === undefined || value === null || isNaN(value)) {
    return '--'
  }
  
  return new Intl.NumberFormat('zh-CN', {
    style: 'currency',
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }).format(value)
}

export const getTimeAgo = (timestamp: Date | string | undefined | null): string => {
  if (!timestamp) {
    return '--'
  }
  
  const now = dayjs()
  const target = dayjs(timestamp)
  const diffMs = now.diff(target)
  const diffSec = Math.floor(diffMs / 1000)
  const diffMin = Math.floor(diffSec / 60)
  const diffHour = Math.floor(diffMin / 60)
  const diffDay = Math.floor(diffHour / 24)
  
  if (diffSec < 60) {
    return '刚刚'
  }
  
  if (diffMin < 60) {
    return `${diffMin}分钟前`
  }
  
  if (diffHour < 24) {
    return `${diffHour}小时前`
  }
  
  if (diffDay < 7) {
    return `${diffDay}天前`
  }
  
  return formatDateShort(timestamp)
}
