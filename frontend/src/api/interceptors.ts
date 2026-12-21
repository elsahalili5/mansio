import {
  AxiosError,
  type InternalAxiosRequestConfig,
} from 'axios'
import { axiosClient } from './client'
import { AUTH_STORAGE_KEY } from '#/modules/auth/components/auth-context'
import { authApi } from '#/modules/auth/api/auth-api'

export const appendAccesTokenIntercetor = (
  config: InternalAxiosRequestConfig,
) => {
  const authStorage = localStorage.getItem(AUTH_STORAGE_KEY)
  const authToken = authStorage ? JSON.parse(authStorage).accessToken : null

  if (authToken) {
    config.headers.Authorization = `Bearer ${authToken}`
  }

  return config
}

let isRefreshing = false
let failedQueue: Array<{ resolve: (token: string) => void; reject: (err: unknown) => void }> = []

const processQueue = (error: unknown, token: string | null) => {
  failedQueue.forEach((p) => (error ? p.reject(error) : p.resolve(token!)))
  failedQueue = []
}

export const refreshTokenInterceptor = async (
  error: AxiosError & { config?: any },
) => {
  const originalRequest = error.config
  const stored = localStorage.getItem(AUTH_STORAGE_KEY)
  const parsedTokens = stored ? JSON.parse(stored) : null
  const refreshTokenValue = parsedTokens ? parsedTokens.refreshToken : null

  if (!error.response || error.response.status !== 401) {
    return Promise.reject(error)
  }

  if (!originalRequest._retry && refreshTokenValue) {
    if (isRefreshing) {
      return new Promise<string>((resolve, reject) => {
        failedQueue.push({ resolve, reject })
      }).then((token) => {
        originalRequest.headers.Authorization = `Bearer ${token}`
        return axiosClient(originalRequest)
      })
    }

    originalRequest._retry = true
    isRefreshing = true

    try {
      const response = await authApi.refreshAccesstoken(refreshTokenValue)
      const newAccessToken = response.data.data.accessToken
      const newRefreshToken = response.data.data.refreshToken

      localStorage.setItem(
        AUTH_STORAGE_KEY,
        JSON.stringify({ accessToken: newAccessToken, refreshToken: newRefreshToken }),
      )

      originalRequest.headers.Authorization = `Bearer ${newAccessToken}`
      processQueue(null, newAccessToken)
      return axiosClient(originalRequest)
    } catch (refreshTokenError) {
      processQueue(refreshTokenError, null)
      localStorage.removeItem(AUTH_STORAGE_KEY)
      window.location.href = '/login'
      return Promise.reject(refreshTokenError)
    } finally {
      isRefreshing = false
    }
  }

  return Promise.reject(error)
}