import axios, { type AxiosInstance, type AxiosRequestConfig, type AxiosResponse, type InternalAxiosRequestConfig } from 'axios'
import { API_BASE_URL, TOKEN_KEY } from '../utils/constants'
import type { ApiResponse } from '../types'

const api: AxiosInstance = axios.create({
  baseURL: API_BASE_URL,
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
})

api.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    const token = localStorage.getItem(TOKEN_KEY)
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }
    return config
  },
  (error) => {
    return Promise.reject(error)
  }
)

api.interceptors.response.use(
  (response: AxiosResponse) => {
    return response.data
  },
  (error) => {
    if (error.response) {
      if (error.response.status === 401) {
        localStorage.removeItem(TOKEN_KEY)
        window.dispatchEvent(new CustomEvent('auth:logout'))
      }
      
      const errorMessage = error.response.data?.error || error.response.data?.message || '请求失败'
      return Promise.reject(new Error(errorMessage))
    }
    
    if (error.request) {
      return Promise.reject(new Error('网络错误，请检查网络连接'))
    }
    
    return Promise.reject(new Error('请求配置错误'))
  }
)

export const request = <T>(config: AxiosRequestConfig): Promise<ApiResponse<T>> => {
  return api.request<unknown, ApiResponse<T>>(config)
}

export const get = <T>(url: string, config?: AxiosRequestConfig): Promise<ApiResponse<T>> => {
  return api.get<unknown, ApiResponse<T>>(url, config)
}

export const post = <T>(url: string, data?: unknown, config?: AxiosRequestConfig): Promise<ApiResponse<T>> => {
  return api.post<unknown, ApiResponse<T>>(url, data, config)
}

export const put = <T>(url: string, data?: unknown, config?: AxiosRequestConfig): Promise<ApiResponse<T>> => {
  return api.put<unknown, ApiResponse<T>>(url, data, config)
}

export const patch = <T>(url: string, data?: unknown, config?: AxiosRequestConfig): Promise<ApiResponse<T>> => {
  return api.patch<unknown, ApiResponse<T>>(url, data, config)
}

export const del = <T>(url: string, config?: AxiosRequestConfig): Promise<ApiResponse<T>> => {
  return api.delete<unknown, ApiResponse<T>>(url, config)
}

export default api
