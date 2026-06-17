import { create } from 'zustand'
import assetService from '../services/assetService'
import type {
  Asset,
  AssetWithDetails,
  HistoricalPricePoint,
  PaginationParams,
  SearchAssetParams,
  TimeRange
} from '../types'

interface AssetState {
  assets: Asset[]
  selectedAsset: AssetWithDetails | null
  priceHistory: HistoricalPricePoint[]
  gainers: Asset[]
  losers: Asset[]
  pagination: {
    page: number
    limit: number
    total: number
    totalPages: number
  } | null
  isLoading: boolean
  isLoadingHistory: boolean
  error: string | null
  searchQuery: string
  selectedTimeRange: TimeRange

  fetchAssets: (params?: PaginationParams) => Promise<void>
  searchAssets: (params: SearchAssetParams & PaginationParams) => Promise<void>
  fetchAssetById: (id: number) => Promise<void>
  fetchAssetBySymbol: (symbol: string) => Promise<Asset | null>
  fetchPriceHistory: (assetId: number, timeRange?: TimeRange) => Promise<void>
  fetchTopGainers: (limit?: number) => Promise<void>
  fetchTopLosers: (limit?: number) => Promise<void>
  setSelectedAsset: (asset: AssetWithDetails | null) => void
  setSearchQuery: (query: string) => void
  setSelectedTimeRange: (range: TimeRange) => void
  clearSelectedAsset: () => void
  clearError: () => void
}

export const useAssetStore = create<AssetState>((set, get) => ({
  assets: [],
  selectedAsset: null,
  priceHistory: [],
  gainers: [],
  losers: [],
  pagination: null,
  isLoading: false,
  isLoadingHistory: false,
  error: null,
  searchQuery: '',
  selectedTimeRange: '24h',

  fetchAssets: async (params?: PaginationParams) => {
    set({ isLoading: true, error: null })
    try {
      const result = await assetService.getAssets(params)
      set({
        assets: result.data,
        pagination: {
          page: result.page,
          limit: result.limit,
          total: result.total,
          totalPages: result.totalPages
        },
        isLoading: false
      })
    } catch (error) {
      set({
        error: error instanceof Error ? error.message : '获取资产列表失败',
        isLoading: false
      })
      throw error
    }
  },

  searchAssets: async (params: SearchAssetParams & PaginationParams) => {
    set({ isLoading: true, error: null })
    try {
      const result = await assetService.searchAssets(params)
      set({
        assets: result.data,
        pagination: {
          page: result.page,
          limit: result.limit,
          total: result.total,
          totalPages: result.totalPages
        },
        searchQuery: params.query || '',
        isLoading: false
      })
    } catch (error) {
      set({
        error: error instanceof Error ? error.message : '搜索资产失败',
        isLoading: false
      })
      throw error
    }
  },

  fetchAssetById: async (id: number) => {
    set({ isLoading: true, error: null })
    try {
      const asset = await assetService.getAssetById(id)
      set({
        selectedAsset: asset,
        isLoading: false
      })
    } catch (error) {
      set({
        error: error instanceof Error ? error.message : '获取资产详情失败',
        isLoading: false
      })
      throw error
    }
  },

  fetchAssetBySymbol: async (symbol: string): Promise<Asset | null> => {
    set({ isLoading: true, error: null })
    try {
      const asset = await assetService.getAssetBySymbol(symbol)
      set({ isLoading: false })
      return asset
    } catch (error) {
      set({
        error: error instanceof Error ? error.message : '获取资产信息失败',
        isLoading: false
      })
      return null
    }
  },

  fetchPriceHistory: async (assetId: number, timeRange?: TimeRange) => {
    const range = timeRange || get().selectedTimeRange
    set({ isLoadingHistory: true, error: null })
    try {
      const history = await assetService.getPriceHistory(assetId, range)
      set({
        priceHistory: history,
        selectedTimeRange: range,
        isLoadingHistory: false
      })
    } catch (error) {
      set({
        error: error instanceof Error ? error.message : '获取价格历史失败',
        isLoadingHistory: false
      })
      throw error
    }
  },

  fetchTopGainers: async (limit: number = 10) => {
    set({ isLoading: true, error: null })
    try {
      const gainers = await assetService.getTopGainers(limit)
      set({
        gainers,
        isLoading: false
      })
    } catch (error) {
      set({
        error: error instanceof Error ? error.message : '获取涨幅榜失败',
        isLoading: false
      })
      throw error
    }
  },

  fetchTopLosers: async (limit: number = 10) => {
    set({ isLoading: true, error: null })
    try {
      const losers = await assetService.getTopLosers(limit)
      set({
        losers,
        isLoading: false
      })
    } catch (error) {
      set({
        error: error instanceof Error ? error.message : '获取跌幅榜失败',
        isLoading: false
      })
      throw error
    }
  },

  setSelectedAsset: (asset: AssetWithDetails | null) => {
    set({ selectedAsset: asset })
  },

  setSearchQuery: (query: string) => {
    set({ searchQuery: query })
  },

  setSelectedTimeRange: (range: TimeRange) => {
    set({ selectedTimeRange: range })
  },

  clearSelectedAsset: () => {
    set({
      selectedAsset: null,
      priceHistory: []
    })
  },

  clearError: () => {
    set({ error: null })
  }
}))

export default useAssetStore
