import { get, patch, del } from './api'
import type {
  Notification,
  NotificationType,
  PaginationParams
} from '../types'

export interface NotificationStats {
  total: number
  unread: number
  read: number
  byType: Record<string, number>
}

export const notificationService = {
  getNotifications: async (
    params?: PaginationParams & { type?: NotificationType; read?: boolean }
  ): Promise<{ data: Notification[]; items: Notification[]; total: number }> => {
    const response = await get<{ notifications: Notification[]; total: number }>('/notifications', { params })
    if (!response.success || !response.data) {
      throw new Error(response.error || '获取通知列表失败')
    }
    return {
      data: response.data.notifications,
      items: response.data.notifications,
      total: response.data.total,
    }
  },

  getUnreadCount: async (): Promise<{ count: number; unreadCount: number }> => {
    const response = await get<{ count: number; unreadCount: number }>('/notifications/unread-count')
    if (!response.success || !response.data) {
      throw new Error(response.error || '获取未读数量失败')
    }
    return {
      count: response.data.unreadCount ?? response.data.count ?? 0,
      unreadCount: response.data.unreadCount ?? response.data.count ?? 0,
    }
  },

  getNotificationStats: async (): Promise<NotificationStats> => {
    const response = await get<NotificationStats>('/notifications/stats')
    if (!response.success || !response.data) {
      throw new Error(response.error || '获取通知统计失败')
    }
    return response.data
  },

  getLatestNotifications: async (limit: number = 10): Promise<Notification[]> => {
    const response = await get<Notification[]>('/notifications/latest', { params: { limit } })
    if (!response.success || !response.data) {
      throw new Error(response.error || '获取最新通知失败')
    }
    return response.data
  },

  getNotificationById: async (id: number): Promise<Notification> => {
    const response = await get<Notification>(`/notifications/${id}`)
    if (!response.success || !response.data) {
      throw new Error(response.error || '获取通知详情失败')
    }
    return response.data
  },

  markAsRead: async (id: number): Promise<Notification> => {
    const response = await patch<Notification>(`/notifications/${id}/read`)
    if (!response.success || !response.data) {
      throw new Error(response.error || '标记为已读失败')
    }
    return response.data
  },

  markAllAsRead: async (): Promise<{ updated: number }> => {
    const response = await patch<{ updated: number; markedCount: number }>('/notifications/read-all')
    if (!response.success || !response.data) {
      throw new Error(response.error || '全部标记已读失败')
    }
    return {
      updated: response.data.markedCount ?? response.data.updated ?? 0,
    }
  },

  deleteNotification: async (id: number): Promise<void> => {
    const response = await del<void>(`/notifications/${id}`)
    if (!response.success) {
      throw new Error(response.error || '删除通知失败')
    }
  },

  clearNotifications: async (): Promise<{ deleted: number }> => {
    const response = await del<{ deleted: number; deletedCount: number }>('/notifications/clear')
    if (!response.success || !response.data) {
      throw new Error(response.error || '清空通知失败')
    }
    return {
      deleted: response.data.deletedCount ?? response.data.deleted ?? 0,
    }
  },

  clearReadNotifications: async (): Promise<{ deleted: number }> => {
    const response = await del<{ deleted: number; deletedCount: number }>('/notifications/clear-read')
    if (!response.success || !response.data) {
      throw new Error(response.error || '清除已读通知失败')
    }
    return {
      deleted: response.data.deletedCount ?? response.data.deleted ?? 0,
    }
  }
}

export default notificationService
