export interface User {
  id: number
  email: string
  username: string
  avatar?: string | null
  bio?: string | null
  createdAt: Date
  updatedAt: Date
}

export interface PublicUser {
  id: number
  email: string
  username: string
  avatar?: string | null
  bio?: string | null
  createdAt: Date
}

export type AssetType = 'stock' | 'crypto' | 'forex' | 'commodity'

export interface Asset {
  id: number
  symbol: string
  name: string
  type: AssetType
  currentPrice: number
  marketCap?: number | null
  volume24h?: number | null
  change24h?: number | null
  imageUrl?: string | null
  description?: string | null
  createdAt: Date
  updatedAt: Date
}

export interface AssetWithDetails extends Asset {
  priceHistories: PriceHistory[]
  portfolios: Portfolio[]
  priceAlerts: PriceAlert[]
  comments: Comment[]
  watchlists: Watchlist[]
}

export type AlertCondition = 'above' | 'below' | 'crosses_above' | 'crosses_below'

export interface PriceAlert {
  id: number
  userId: number
  assetId: number
  targetPrice: number
  condition: AlertCondition
  active: boolean
  triggered: boolean
  lastTriggeredAt?: Date | null
  cooldownHours: number
  createdAt: Date
  updatedAt: Date
  user?: User
  asset?: Asset
}

export interface Portfolio {
  id: number
  userId: number
  assetId: number
  quantity: number
  avgCost: number
  notes?: string | null
  createdAt: Date
  updatedAt: Date
  user?: User
  asset?: Asset
}

export interface PortfolioWithAsset extends Portfolio {
  asset: Asset
}

export interface PortfolioWithValue extends PortfolioWithAsset {
  currentValue: number
  totalCost: number
  profit: number
  profitPercent: number
  profitLoss: number
  profitLossPercent: number
  dailyChange: number
  dailyChangePercent: number
  weight: number
}

export interface PriceHistory {
  id: number
  assetId: number
  price: number
  volume?: number | null
  timestamp: Date
  asset?: Asset
}

export type SentimentType = 'positive' | 'negative' | 'neutral'

export interface Comment {
  id: number
  userId: number
  assetId: number
  content: string
  sentiment: SentimentType
  priceAtComment?: number | null
  createdAt: Date
  updatedAt: Date
  user?: User
  asset?: Asset
}

export interface CommentWithUser extends Omit<Comment, 'user'> {
  user: PublicUser
}

export interface Watchlist {
  id: number
  userId: number
  assetId: number
  createdAt: Date
  user?: User
  asset?: Asset
}

export interface WatchlistWithAsset extends Watchlist {
  asset: Asset
}

export type NotificationType = 'price_alert' | 'system' | 'comment_reply' | 'portfolio_update' | 'comment' | 'watchlist'

export interface Notification {
  id: number
  userId: number
  type: NotificationType
  title: string
  message: string
  read: boolean
  createdAt: Date
  user?: User
}

export interface AuthPayload {
  token: string
  user: PublicUser
}

export interface LoginRequest {
  email: string
  password: string
}

export interface RegisterRequest {
  email: string
  username: string
  password: string
}

export interface UpdateProfileRequest {
  username?: string
  avatar?: string
  bio?: string
}

export interface ChangePasswordRequest {
  currentPassword: string
  newPassword: string
}

export interface CreatePriceAlertRequest {
  assetId: number
  targetPrice: number
  condition: AlertCondition
  cooldownHours?: number
}

export interface UpdatePriceAlertRequest {
  targetPrice?: number
  condition?: AlertCondition
  active?: boolean
  cooldownHours?: number
}

export interface CreatePortfolioRequest {
  assetId: number
  quantity: number
  avgCost: number
  notes?: string
}

export interface UpdatePortfolioRequest {
  quantity?: number
  avgCost?: number
  notes?: string
}

export interface CreateCommentRequest {
  assetId: number
  content: string
  sentiment?: SentimentType
}

export interface PaginationParams {
  page?: number
  limit?: number
}

export interface PaginationResult<T> {
  data?: T[]
  items?: T[]
  assets?: T[]
  notifications?: T[]
  total: number
  page: number
  limit: number
  totalPages: number
}

export interface ApiResponse<T = void> {
  success: boolean
  data?: T
  error?: string
  message?: string
}

export interface PriceUpdateEvent {
  symbol: string
  oldPrice: number
  newPrice: number
  changePercent: number
  change24h: number
  volume24h: number
  timestamp: Date
}

export interface MarketSummary {
  totalMarketCap: number
  totalVolume24h: number
  gainers: PriceUpdateEvent[]
  losers: PriceUpdateEvent[]
}

export interface HistoricalPricePoint {
  timestamp: Date
  price: number
  volume?: number
}

export interface SearchAssetParams {
  query?: string
  type?: AssetType
  minPrice?: number
  maxPrice?: number
  sortBy?: 'price' | 'marketCap' | 'change24h' | 'name'
  sortOrder?: 'asc' | 'desc'
}

export type TimeRange = '1h' | '24h' | '7d' | '30d' | '1y' | 'all'

export interface MarketIndex {
  symbol: string
  name: string
  value: number
  change: number
  changePercent: number
}

export interface PortfolioStats {
  totalValue: number
  totalCost: number
  totalProfitLoss: number
  totalProfitLossPercent: number
}

export interface AllocationItem {
  assetId: number
  symbol: string
  name: string
  value: number
  percentage: number
  color: string
}

export interface WatchlistStats {
  totalAssets: number
  totalValue: number
  avgChange24h: number
  gainersCount: number
  losersCount: number
}
