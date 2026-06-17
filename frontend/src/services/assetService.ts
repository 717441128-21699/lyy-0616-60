import { get } from './api'
import type {
  Asset,
  AssetWithDetails,
  PaginationParams,
  PaginationResult,
  SearchAssetParams,
  HistoricalPricePoint,
  TimeRange
} from '../types'

export const assetService = {
  getAssets: async (params?: PaginationParams): Promise<PaginationResult<Asset>> => {
    const response = await get<PaginationResult<Asset>>('/assets', { params })
    if (!response.success || !response.data) {
      throw new Error(response.error || '获取资产列表失败')
    }
    return response.data
  },

  searchAssets: async (params: SearchAssetParams & PaginationParams): Promise<PaginationResult<Asset>> => {
    const response = await get<PaginationResult<Asset>>('/assets/search', { params })
    if (!response.success || !response.data) {
      throw new Error(response.error || '搜索资产失败')
    }
    return response.data
  },

  getAssetById: async (id: number): Promise<AssetWithDetails> => {
    const response = await get<AssetWithDetails>(`/assets/${id}`)
    if (!response.success || !response.data) {
      throw new Error(response.error || '获取资产详情失败')
    }
    return response.data
  },

  getAssetBySymbol: async (symbol: string): Promise<Asset> => {
    const response = await get<Asset>(`/assets/symbol/${symbol}`)
    if (!response.success || !response.data) {
      throw new Error(response.error || '获取资产信息失败')
    }
    return response.data
  },

  getPriceHistory: async (
    assetId: number,
    timeRange: TimeRange = '24h'
  ): Promise<HistoricalPricePoint[]> => {
    const response = await get<HistoricalPricePoint[]>(`/assets/${assetId}/price-history`, {
      params: { timeRange }
    })
    if (!response.success || !response.data) {
      throw new Error(response.error || '获取价格历史失败')
    }
    return response.data
  },

  getTopGainers: async (limit: number = 10): Promise<Asset[]> => {
    const response = await get<Asset[]>('/assets/top/gainers', { params: { limit } })
    if (!response.success || !response.data) {
      throw new Error(response.error || '获取涨幅榜失败')
    }
    return response.data
  },

  getTopLosers: async (limit: number = 10): Promise<Asset[]> => {
    const response = await get<Asset[]>('/assets/top/losers', { params: { limit } })
    if (!response.success || !response.data) {
      throw new Error(response.error || '获取跌幅榜失败')
    }
    return response.data
  }
}

export default assetService
