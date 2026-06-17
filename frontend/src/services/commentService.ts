import { get, post, put, del } from './api'
import type {
  Comment,
  CommentWithUser,
  CreateCommentRequest,
  PaginationParams,
  PaginationResult,
  SentimentType
} from '../types'

export interface SentimentStats {
  positive: number
  negative: number
  neutral: number
  total: number
  sentimentScore: number
}

export interface PriceImpactData {
  averagePriceAfterComment: number
  priceChangePercent: number
  sampleSize: number
  timeWindow: string
}

export const commentService = {
  createComment: async (data: CreateCommentRequest): Promise<CommentWithUser> => {
    const response = await post<CommentWithUser>('/comments', data)
    if (!response.success || !response.data) {
      throw new Error(response.error || '发表评论失败')
    }
    return response.data
  },

  getCommentsByAsset: async (
    assetId: number,
    params?: PaginationParams & { sentiment?: SentimentType }
  ): Promise<PaginationResult<CommentWithUser>> => {
    const response = await get<PaginationResult<CommentWithUser>>(`/comments/asset/${assetId}`, { params })
    if (!response.success || !response.data) {
      throw new Error(response.error || '获取资产评论失败')
    }
    return response.data
  },

  getSentimentStats: async (assetId: number): Promise<SentimentStats> => {
    const response = await get<SentimentStats>(`/comments/asset/${assetId}/sentiment`)
    if (!response.success || !response.data) {
      throw new Error(response.error || '获取情绪统计失败')
    }
    return response.data
  },

  getPriceImpact: async (assetId: number): Promise<PriceImpactData> => {
    const response = await get<PriceImpactData>(`/comments/asset/${assetId}/price-impact`)
    if (!response.success || !response.data) {
      throw new Error(response.error || '获取价格影响失败')
    }
    return response.data
  },

  getCommentCount: async (assetId: number): Promise<{ count: number }> => {
    const response = await get<{ count: number }>(`/comments/asset/${assetId}/count`)
    if (!response.success || !response.data) {
      throw new Error(response.error || '获取评论数量失败')
    }
    return response.data
  },

  getCommentsByUser: async (
    userId: number,
    params?: PaginationParams
  ): Promise<PaginationResult<CommentWithUser>> => {
    const response = await get<PaginationResult<CommentWithUser>>(`/comments/user/${userId}`, { params })
    if (!response.success || !response.data) {
      throw new Error(response.error || '获取用户评论失败')
    }
    return response.data
  },

  getRecentComments: async (limit: number = 20): Promise<CommentWithUser[]> => {
    const response = await get<CommentWithUser[]>('/comments/recent', { params: { limit } })
    if (!response.success || !response.data) {
      throw new Error(response.error || '获取最新评论失败')
    }
    return response.data
  },

  getCommentById: async (id: number): Promise<CommentWithUser> => {
    const response = await get<CommentWithUser>(`/comments/${id}`)
    if (!response.success || !response.data) {
      throw new Error(response.error || '获取评论详情失败')
    }
    return response.data
  },

  updateComment: async (id: number, content: string): Promise<Comment> => {
    const response = await put<Comment>(`/comments/${id}`, { content })
    if (!response.success || !response.data) {
      throw new Error(response.error || '更新评论失败')
    }
    return response.data
  },

  deleteComment: async (id: number): Promise<void> => {
    const response = await del<void>(`/comments/${id}`)
    if (!response.success) {
      throw new Error(response.error || '删除评论失败')
    }
  },

  likeComment: async (id: number): Promise<void> => {
    const response = await post<void>(`/comments/${id}/like`)
    if (!response.success) {
      throw new Error(response.error || '点赞失败')
    }
  },

  dislikeComment: async (id: number): Promise<void> => {
    const response = await post<void>(`/comments/${id}/dislike`)
    if (!response.success) {
      throw new Error(response.error || '操作失败')
    }
  }
}

export default commentService
