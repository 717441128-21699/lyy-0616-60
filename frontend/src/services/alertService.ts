import { get, post, put, patch, del } from './api'
import type {
  PriceAlert,
  CreatePriceAlertRequest,
  UpdatePriceAlertRequest,
  PaginationParams,
  PaginationResult
} from '../types'

export const alertService = {
  createAlert: async (data: CreatePriceAlertRequest): Promise<PriceAlert> => {
    const response = await post<PriceAlert>('/alerts', data)
    if (!response.success || !response.data) {
      throw new Error(response.error || '创建价格提醒失败')
    }
    return response.data
  },

  getAlerts: async (params?: PaginationParams & { active?: boolean }): Promise<PaginationResult<PriceAlert>> => {
    const response = await get<PaginationResult<PriceAlert>>('/alerts', { params })
    if (!response.success || !response.data) {
      throw new Error(response.error || '获取价格提醒列表失败')
    }
    return response.data
  },

  getAlertById: async (id: number): Promise<PriceAlert> => {
    const response = await get<PriceAlert>(`/alerts/${id}`)
    if (!response.success || !response.data) {
      throw new Error(response.error || '获取价格提醒详情失败')
    }
    return response.data
  },

  updateAlert: async (id: number, data: UpdatePriceAlertRequest): Promise<PriceAlert> => {
    const response = await put<PriceAlert>(`/alerts/${id}`, data)
    if (!response.success || !response.data) {
      throw new Error(response.error || '更新价格提醒失败')
    }
    return response.data
  },

  deleteAlert: async (id: number): Promise<void> => {
    const response = await del<void>(`/alerts/${id}`)
    if (!response.success) {
      throw new Error(response.error || '删除价格提醒失败')
    }
  },

  toggleAlert: async (id: number): Promise<PriceAlert> => {
    const response = await patch<PriceAlert>(`/alerts/${id}/toggle`)
    if (!response.success || !response.data) {
      throw new Error(response.error || '切换提醒状态失败')
    }
    return response.data
  },

  resetAlert: async (id: number): Promise<PriceAlert> => {
    const response = await patch<PriceAlert>(`/alerts/${id}/reset`)
    if (!response.success || !response.data) {
      throw new Error(response.error || '重置提醒触发状态失败')
    }
    return response.data
  },

  deleteAlertsByAsset: async (assetId: number): Promise<void> => {
    const response = await del<void>(`/alerts/asset/${assetId}`)
    if (!response.success) {
      throw new Error(response.error || '删除资产提醒失败')
    }
  },

  triggerAlert: async (id: number): Promise<PriceAlert> => {
    const response = await post<PriceAlert>(`/alerts/${id}/trigger`)
    if (!response.success || !response.data) {
      throw new Error(response.error || '触发提醒失败')
    }
    return response.data
  }
}

export default alertService
