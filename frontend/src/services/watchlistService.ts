import { get, post, del } from './api'
import type {
  Watchlist,
  WatchlistWithAsset,
  PaginationParams,
  Asset
} from '../types'

export interface WatchlistStats {
  totalAssets: number
  totalValue: number
  avgChange24h: number
  gainersCount: number
  losersCount: number
}

export interface WatchlistToggleResult {
  added: boolean
  watchlist: Watchlist
}

export const watchlistService = {
  addToWatchlist: async (assetId: number): Promise<Watchlist> => {
    const response = await post<Watchlist>('/watchlist', { assetId })
    if (!response.success || !response.data) {
      throw new Error(response.error || '添加到自选失败')
    }
    return response.data
  },

  toggleWatchlist: async (assetId: number): Promise<WatchlistToggleResult> => {
    const response = await post<WatchlistToggleResult>('/watchlist/toggle', { assetId })
    if (!response.success || !response.data) {
      throw new Error(response.error || '切换自选状态失败')
    }
    return response.data
  },

  batchAddToWatchlist: async (assetIds: number[]): Promise<Watchlist[]> => {
    const response = await post<Watchlist[]>('/watchlist/batch', { assetIds })
    if (!response.success || !response.data) {
      throw new Error(response.error || '批量添加自选失败')
    }
    return response.data
  },

  getWatchlist: async (params?: PaginationParams): Promise<{ data: WatchlistWithAsset[]; items: WatchlistWithAsset[]; total: number }> => {
    const response = await get<WatchlistWithAsset[]>('/watchlist', { params })
    if (!response.success || !response.data) {
      throw new Error(response.error || '获取自选列表失败')
    }
    return {
      data: response.data,
      items: response.data,
      total: response.data.length,
    }
  },

  getWatchlistWithPrices: async (): Promise<WatchlistWithAsset[]> => {
    const response = await get<WatchlistWithAsset[]>('/watchlist/with-prices')
    if (!response.success || !response.data) {
      throw new Error(response.error || '获取带价格的自选失败')
    }
    return response.data
  },

  getWatchlistStats: async (): Promise<WatchlistStats> => {
    const response = await get<WatchlistStats>('/watchlist/stats')
    if (!response.success || !response.data) {
      throw new Error(response.error || '获取自选统计失败')
    }
    return {
      totalAssets: response.data.totalAssets ?? 0,
      totalValue: response.data.totalValue ?? 0,
      avgChange24h: response.data.avgChange24h ?? 0,
      gainersCount: response.data.gainersCount ?? 0,
      losersCount: response.data.losersCount ?? 0,
    }
  },

  getBestPerformer: async (): Promise<Asset> => {
    const response = await get<Asset>('/watchlist/best-performer')
    if (!response.success || !response.data) {
      throw new Error(response.error || '获取最佳表现失败')
    }
    return response.data
  },

  getWorstPerformer: async (): Promise<Asset> => {
    const response = await get<Asset>('/watchlist/worst-performer')
    if (!response.success || !response.data) {
      throw new Error(response.error || '获取最差表现失败')
    }
    return response.data
  },

  checkWatchlist: async (assetId: number): Promise<{ inWatchlist: boolean; watchlistId?: number }> => {
    const response = await get<{ inWatchlist: boolean; watchlistId?: number }>(`/watchlist/check/${assetId}`)
    if (!response.success || !response.data) {
      throw new Error(response.error || '检查自选状态失败')
    }
    return response.data
  },

  deleteWatchlist: async (id: number): Promise<void> => {
    const response = await del<void>(`/watchlist/${id}`)
    if (!response.success) {
      throw new Error(response.error || '删除自选失败')
    }
  },

  deleteWatchlistByAsset: async (assetId: number): Promise<void> => {
    const response = await del<void>(`/watchlist/asset/${assetId}`)
    if (!response.success) {
      throw new Error(response.error || '删除资产自选失败')
    }
  },

  batchDeleteWatchlist: async (ids: number[]): Promise<void> => {
    const response = await del<void>('/watchlist/batch', { data: { ids } })
    if (!response.success) {
      throw new Error(response.error || '批量删除自选失败')
    }
  },

  clearWatchlist: async (): Promise<void> => {
    const response = await del<void>('/watchlist/clear')
    if (!response.success) {
      throw new Error(response.error || '清空自选失败')
    }
  }
}

export default watchlistService
