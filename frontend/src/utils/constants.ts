import type { AssetType, AlertCondition, NotificationType, TimeRange } from '../types'

export const API_BASE_URL = '/api'

export const TOKEN_KEY = 'auth_token'

export const DEFAULT_PAGE_SIZE = 20

export const MAX_PAGE_SIZE = 100

export const ASSET_TYPE_LABELS: Record<AssetType, string> = {
  stock: '股票',
  crypto: '加密货币',
  forex: '外汇',
  commodity: '大宗商品'
}

export const ASSET_TYPE_COLORS: Record<AssetType, string> = {
  stock: '#1890ff',
  crypto: '#52c41a',
  forex: '#722ed1',
  commodity: '#fa8c16'
}

export const ALERT_CONDITION_LABELS: Record<AlertCondition, string> = {
  above: '高于',
  below: '低于',
  crosses_above: '向上突破',
  crosses_below: '向下突破'
}

export const NOTIFICATION_TYPE_LABELS: Record<NotificationType, string> = {
  price_alert: '价格提醒',
  system: '系统通知',
  comment_reply: '评论回复',
  portfolio_update: '投资组合更新',
  comment: '评论',
  watchlist: '自选提醒'
}

export const NOTIFICATION_TYPE_COLORS: Record<NotificationType, string> = {
  price_alert: '#faad14',
  system: '#1890ff',
  comment_reply: '#52c41a',
  portfolio_update: '#722ed1',
  comment: '#13c2c2',
  watchlist: '#eb2f96'
}

export const TIME_RANGE_LABELS: Record<TimeRange, string> = {
  '1h': '1小时',
  '24h': '24小时',
  '7d': '7天',
  '30d': '30天',
  '1y': '1年',
  'all': '全部'
}

export const TIME_RANGE_INTERVALS: Record<TimeRange, number> = {
  '1h': 60 * 60 * 1000,
  '24h': 24 * 60 * 60 * 1000,
  '7d': 7 * 24 * 60 * 60 * 1000,
  '30d': 30 * 24 * 60 * 60 * 1000,
  '1y': 365 * 24 * 60 * 60 * 1000,
  'all': Infinity
}

export const SENTIMENT_LABELS: Record<string, string> = {
  positive: '看涨',
  negative: '看跌',
  neutral: '中性'
}

export const SENTIMENT_COLORS: Record<string, string> = {
  positive: '#52c41a',
  negative: '#ff4d4f',
  neutral: '#8c8c8c'
}

export const PRICE_CHANGE_COLORS = {
  up: '#52c41a',
  down: '#ff4d4f',
  neutral: '#8c8c8c'
}

export const DEFAULT_COOLDOWN_HOURS = 24

export const MIN_PASSWORD_LENGTH = 6

export const MAX_USERNAME_LENGTH = 20

export const MAX_COMMENT_LENGTH = 500

export const MAX_NOTES_LENGTH = 200

export const DEBOUNCE_DELAY = 300

export const REFRESH_INTERVAL = 5000
