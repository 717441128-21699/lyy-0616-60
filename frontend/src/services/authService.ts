import { get, post, put } from './api'
import type {
  PublicUser,
  AuthPayload,
  LoginRequest,
  RegisterRequest,
  UpdateProfileRequest,
  ChangePasswordRequest
} from '../types'

export const authService = {
  login: async (data: LoginRequest): Promise<AuthPayload> => {
    const response = await post<AuthPayload>('/auth/login', data)
    if (!response.success || !response.data) {
      throw new Error(response.error || '登录失败')
    }
    return response.data
  },

  register: async (data: RegisterRequest): Promise<AuthPayload> => {
    const response = await post<AuthPayload>('/auth/register', data)
    if (!response.success || !response.data) {
      throw new Error(response.error || '注册失败')
    }
    return response.data
  },

  getCurrentUser: async (): Promise<PublicUser> => {
    const response = await get<PublicUser>('/auth/me')
    if (!response.success || !response.data) {
      throw new Error(response.error || '获取用户信息失败')
    }
    return response.data
  },

  updateProfile: async (data: UpdateProfileRequest): Promise<PublicUser> => {
    const response = await put<PublicUser>('/auth/profile', data)
    if (!response.success || !response.data) {
      throw new Error(response.error || '更新资料失败')
    }
    return response.data
  },

  refreshToken: async (): Promise<{ token: string }> => {
    const response = await post<{ token: string }>('/auth/refresh-token')
    if (!response.success || !response.data) {
      throw new Error(response.error || '刷新令牌失败')
    }
    return response.data
  },

  changePassword: async (data: ChangePasswordRequest): Promise<void> => {
    const response = await put<void>('/auth/password', data)
    if (!response.success) {
      throw new Error(response.error || '修改密码失败')
    }
  },

  checkHealth: async (): Promise<{ status: string; timestamp: string; uptime: number }> => {
    const response = await get<{ status: string; timestamp: string; uptime: number }>('/health')
    if (!response.success || !response.data) {
      throw new Error(response.error || '健康检查失败')
    }
    return response.data
  }
}

export default authService
