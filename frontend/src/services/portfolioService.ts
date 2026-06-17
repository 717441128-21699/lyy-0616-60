import { get, post, put, patch, del } from './api'
import type {
  Portfolio,
  PortfolioWithAsset,
  PortfolioWithValue,
  CreatePortfolioRequest,
  UpdatePortfolioRequest,
  PaginationParams,
  PaginationResult
} from '../types'

export interface PortfolioStats {
  totalValue: number
  totalCost: number
  totalProfitLoss: number
  totalProfitLossPercent: number
  totalProfit: number
  totalProfitPercent: number
  dailyChange: number
  dailyChangePercent: number
  assetCount: number
}

export interface AllocationItem {
  assetId: number
  symbol: string
  name: string
  value: number
  percentage: number
  color: string
}

export const portfolioService = {
  addToPortfolio: async (data: CreatePortfolioRequest): Promise<Portfolio> => {
    const response = await post<Portfolio>('/portfolio', data)
    if (!response.success || !response.data) {
      throw new Error(response.error || '添加到投资组合失败')
    }
    return response.data
  },

  getPortfolio: async (params?: PaginationParams): Promise<PaginationResult<PortfolioWithAsset>> => {
    const response = await get<PaginationResult<PortfolioWithAsset>>('/portfolio', { params })
    if (!response.success || !response.data) {
      throw new Error(response.error || '获取投资组合失败')
    }
    return response.data
  },

  getDetailedPortfolio: async (): Promise<PortfolioWithValue[]> => {
    const response = await get<PortfolioWithValue[]>('/portfolio/detailed')
    if (!response.success || !response.data) {
      throw new Error(response.error || '获取详细投资组合失败')
    }
    return response.data
  },

  getPortfolioStats: async (): Promise<PortfolioStats> => {
    const response = await get<PortfolioStats>('/portfolio/stats')
    if (!response.success || !response.data) {
      throw new Error(response.error || '获取投资组合统计失败')
    }
    return {
      totalValue: response.data.totalValue ?? 0,
      totalCost: response.data.totalCost ?? 0,
      totalProfitLoss: response.data.totalProfitLoss ?? response.data.totalProfit ?? 0,
      totalProfitLossPercent: response.data.totalProfitLossPercent ?? response.data.totalProfitPercent ?? 0,
      totalProfit: response.data.totalProfit ?? response.data.totalProfitLoss ?? 0,
      totalProfitPercent: response.data.totalProfitPercent ?? response.data.totalProfitLossPercent ?? 0,
      dailyChange: response.data.dailyChange ?? 0,
      dailyChangePercent: response.data.dailyChangePercent ?? 0,
      assetCount: response.data.assetCount ?? 0,
    }
  },

  getPortfolioAllocation: async (): Promise<AllocationItem[]> => {
    const response = await get<AllocationItem[]>('/portfolio/allocation')
    if (!response.success || !response.data) {
      throw new Error(response.error || '获取资产配置失败')
    }
    return response.data.map(item => ({
      assetId: item.assetId ?? 0,
      symbol: item.symbol ?? '',
      name: item.name ?? '',
      value: item.value ?? 0,
      percentage: item.percentage ?? 0,
      color: item.color ?? '#5B8FF9',
    }))
  },

  getPortfolioByAsset: async (assetId: number): Promise<PortfolioWithAsset | null> => {
    const response = await get<PortfolioWithAsset | null>(`/portfolio/asset/${assetId}`)
    if (!response.success) {
      throw new Error(response.error || '获取资产持仓失败')
    }
    return response.data ?? null
  },

  getPortfolioById: async (id: number): Promise<PortfolioWithAsset> => {
    const response = await get<PortfolioWithAsset>(`/portfolio/${id}`)
    if (!response.success || !response.data) {
      throw new Error(response.error || '获取持仓详情失败')
    }
    return response.data
  },

  updatePortfolio: async (id: number, data: UpdatePortfolioRequest): Promise<Portfolio> => {
    const response = await put<Portfolio>(`/portfolio/${id}`, data)
    if (!response.success || !response.data) {
      throw new Error(response.error || '更新持仓失败')
    }
    return response.data
  },

  adjustQuantity: async (id: number, quantityChange: number): Promise<Portfolio> => {
    const response = await patch<Portfolio>(`/portfolio/${id}/adjust`, { quantityChange })
    if (!response.success || !response.data) {
      throw new Error(response.error || '调整持仓数量失败')
    }
    return response.data
  },

  deletePortfolio: async (id: number): Promise<void> => {
    const response = await del<void>(`/portfolio/${id}`)
    if (!response.success) {
      throw new Error(response.error || '删除持仓失败')
    }
  },

  deletePortfolioByAsset: async (assetId: number): Promise<void> => {
    const response = await del<void>(`/portfolio/asset/${assetId}`)
    if (!response.success) {
      throw new Error(response.error || '删除资产持仓失败')
    }
  }
}

export default portfolioService
