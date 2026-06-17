import { get, post } from './api'
import type {
  MarketSummary,
  PriceUpdateEvent,
  Asset,
  PaginationParams,
  PaginationResult
} from '../types'

export interface MarketIndex {
  symbol: string
  name: string
  value: number
  change: number
  changePercent: number
}

export interface HeatmapData {
  symbol: string
  name: string
  value: number
  changePercent: number
  marketCap: number
  color: string
}

export interface SectorPerformance {
  sector: string
  changePercent: number
  marketCap: number
  volume24h: number
  topGainer: Asset
  topLoser: Asset
}

export const marketService = {
  getMarketSummary: async (): Promise<MarketSummary> => {
    const response = await get<MarketSummary>('/market/summary')
    if (!response.success || !response.data) {
      throw new Error(response.error || '获取市场概览失败')
    }
    return response.data
  },

  getMarketIndices: async (): Promise<MarketIndex[]> => {
    const response = await get<{ all: any; stocks: any; crypto: any }>('/market/indices')
    if (!response.success || !response.data) {
      throw new Error(response.error || '获取市场指数失败')
    }
    
    const indices: MarketIndex[] = []
    
    if (response.data.all) {
      indices.push({
        symbol: 'ALL',
        name: '综合指数',
        value: response.data.all.totalMarketCap,
        change: response.data.all.weightedChange24h * 100,
        changePercent: response.data.all.weightedChange24h,
      })
    }
    
    if (response.data.stocks) {
      indices.push({
        symbol: 'STOCKS',
        name: '股票指数',
        value: response.data.stocks.totalMarketCap,
        change: response.data.stocks.weightedChange24h * 100,
        changePercent: response.data.stocks.weightedChange24h,
      })
    }
    
    if (response.data.crypto) {
      indices.push({
        symbol: 'CRYPTO',
        name: '加密货币指数',
        value: response.data.crypto.totalMarketCap,
        change: response.data.crypto.weightedChange24h * 100,
        changePercent: response.data.crypto.weightedChange24h,
      })
    }
    
    return indices
  },

  getGainers: async (limit: number = 20): Promise<Asset[]> => {
    const response = await get<Asset[]>('/market/gainers', { params: { limit } })
    if (!response.success || !response.data) {
      throw new Error(response.error || '获取涨幅榜失败')
    }
    return response.data
  },

  getLosers: async (limit: number = 20): Promise<Asset[]> => {
    const response = await get<Asset[]>('/market/losers', { params: { limit } })
    if (!response.success || !response.data) {
      throw new Error(response.error || '获取跌幅榜失败')
    }
    return response.data
  },

  getMostActive: async (limit: number = 20): Promise<Asset[]> => {
    const response = await get<Asset[]>('/market/most-active', { params: { limit } })
    if (!response.success || !response.data) {
      throw new Error(response.error || '获取最活跃失败')
    }
    return response.data
  },

  getByMarketCap: async (
    params?: PaginationParams & { type?: string }
  ): Promise<PaginationResult<Asset>> => {
    const response = await get<PaginationResult<Asset>>('/market/by-market-cap', { params })
    if (!response.success || !response.data) {
      throw new Error(response.error || '获取市值排行失败')
    }
    return response.data
  },

  getTrending: async (limit: number = 20): Promise<Asset[]> => {
    const response = await get<Asset[]>('/market/trending', { params: { limit } })
    if (!response.success || !response.data) {
      throw new Error(response.error || '获取热门资产失败')
    }
    return response.data
  },

  getHeatmap: async (): Promise<HeatmapData[]> => {
    const response = await get<HeatmapData[]>('/market/heatmap')
    if (!response.success || !response.data) {
      throw new Error(response.error || '获取热力图数据失败')
    }
    return response.data
  },

  getSectorPerformance: async (): Promise<SectorPerformance[]> => {
    const response = await get<SectorPerformance[]>('/market/sector-performance')
    if (!response.success || !response.data) {
      throw new Error(response.error || '获取板块表现失败')
    }
    return response.data
  },

  simulatePriceUpdate: async (): Promise<PriceUpdateEvent[]> => {
    const response = await post<PriceUpdateEvent[]>('/market/simulate-update')
    if (!response.success || !response.data) {
      throw new Error(response.error || '触发价格模拟更新失败')
    }
    return response.data
  },

  getSimulatorAssets: async (): Promise<Asset[]> => {
    const response = await get<Asset[]>('/market/simulator/assets')
    if (!response.success || !response.data) {
      throw new Error(response.error || '获取模拟器资产失败')
    }
    return response.data
  }
}

export default marketService
