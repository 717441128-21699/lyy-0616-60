import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import authService from '../services/authService'
import { TOKEN_KEY } from '../utils/constants'
import type {
  PublicUser,
  LoginRequest,
  RegisterRequest,
  UpdateProfileRequest,
  ChangePasswordRequest
} from '../types'

interface AuthState {
  user: PublicUser | null
  token: string | null
  isAuthenticated: boolean
  isLoading: boolean
  error: string | null

  login: (data: LoginRequest) => Promise<void>
  register: (data: RegisterRequest) => Promise<void>
  logout: () => void
  getCurrentUser: () => Promise<void>
  updateProfile: (data: UpdateProfileRequest) => Promise<void>
  changePassword: (data: ChangePasswordRequest) => Promise<void>
  setToken: (token: string) => void
  clearError: () => void
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user: null,
      token: null,
      isAuthenticated: false,
      isLoading: false,
      error: null,

      login: async (data: LoginRequest) => {
        set({ isLoading: true, error: null })
        try {
          const result = await authService.login(data)
          localStorage.setItem(TOKEN_KEY, result.token)
          set({
            user: result.user,
            token: result.token,
            isAuthenticated: true,
            isLoading: false
          })
        } catch (error) {
          set({
            error: error instanceof Error ? error.message : '登录失败',
            isLoading: false
          })
          throw error
        }
      },

      register: async (data: RegisterRequest) => {
        set({ isLoading: true, error: null })
        try {
          const result = await authService.register(data)
          localStorage.setItem(TOKEN_KEY, result.token)
          set({
            user: result.user,
            token: result.token,
            isAuthenticated: true,
            isLoading: false
          })
        } catch (error) {
          set({
            error: error instanceof Error ? error.message : '注册失败',
            isLoading: false
          })
          throw error
        }
      },

      logout: () => {
        localStorage.removeItem(TOKEN_KEY)
        set({
          user: null,
          token: null,
          isAuthenticated: false,
          error: null
        })
      },

      getCurrentUser: async () => {
        set({ isLoading: true, error: null })
        try {
          const user = await authService.getCurrentUser()
          set({
            user,
            isAuthenticated: true,
            isLoading: false
          })
        } catch (error) {
          localStorage.removeItem(TOKEN_KEY)
          set({
            user: null,
            token: null,
            isAuthenticated: false,
            error: error instanceof Error ? error.message : '获取用户信息失败',
            isLoading: false
          })
          throw error
        }
      },

      updateProfile: async (data: UpdateProfileRequest) => {
        set({ isLoading: true, error: null })
        try {
          const user = await authService.updateProfile(data)
          set({
            user,
            isLoading: false
          })
        } catch (error) {
          set({
            error: error instanceof Error ? error.message : '更新资料失败',
            isLoading: false
          })
          throw error
        }
      },

      changePassword: async (data: ChangePasswordRequest) => {
        set({ isLoading: true, error: null })
        try {
          await authService.changePassword(data)
          set({ isLoading: false })
        } catch (error) {
          set({
            error: error instanceof Error ? error.message : '修改密码失败',
            isLoading: false
          })
          throw error
        }
      },

      setToken: (token: string) => {
        localStorage.setItem(TOKEN_KEY, token)
        set({ token, isAuthenticated: true })
      },

      clearError: () => {
        set({ error: null })
      }
    }),
    {
      name: 'auth-storage',
      partialize: (state) => ({
        user: state.user,
        token: state.token,
        isAuthenticated: state.isAuthenticated
      })
    }
  )
)

export default useAuthStore
