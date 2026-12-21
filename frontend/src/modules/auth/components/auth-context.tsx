import { createContext, useEffect, useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import {
  type AuthUser,
  type LoginUserInput,
  type LoginUserResponse,
  type RoleType,
} from '@mansio/shared'
import { authApi } from '../api/auth-api'
import LoadingUser from './loading-user'

export const AUTH_STORAGE_KEY = 'mansio-auth'

type StoredAuth = {
  accessToken: string
  refreshToken: string
}

export type AuthContextValue = {
  isAuthenticated: boolean
  user: AuthUser | null
  accessToken: string | null
  login: (payload: LoginUserInput) => Promise<LoginUserResponse>
  logout: () => void
  setSession: (session: LoginUserResponse) => void
  hasRole: (role: RoleType | RoleType[]) => boolean
  refreshUser: () => Promise<void>
}

export const AuthContext = createContext<AuthContextValue | undefined>(
  undefined,
)

function readStoredAuth(): StoredAuth | null {
  const rawValue = localStorage.getItem(AUTH_STORAGE_KEY)
  if (!rawValue) return null

  try {
    return JSON.parse(rawValue) as StoredAuth
  } catch {
    localStorage.removeItem(AUTH_STORAGE_KEY)
    return null
  }
}

interface AuthProviderProps {
  children: ReactNode
}
export function AuthProvider(props: AuthProviderProps) {
  const { children } = props
  const initialState = readStoredAuth()
  const [user, setUser] = useState<AuthUser | null>(null)
  const [isLoading, setIsLoading] = useState(Boolean(initialState?.accessToken))

  useEffect(() => {
    if (!initialState?.accessToken || user) {
      return
    }

    setIsLoading(true)

    const loadCurrentUser = async () => {
      try {
        const currentUser = await authApi.me()
        setUser(currentUser)
      } catch {
        logout()
      } finally {
        setIsLoading(false)
      }
    }

    loadCurrentUser()
  }, [initialState?.accessToken, user])
  // 'Sa herë ndryshon token ose user, kontrollo login statusin'

  const hasRole = (role: RoleType | RoleType[]) => {
    return (
      user?.user_roles.some((userRole) => {
        if (Array.isArray(role)) {
          return role.includes(userRole.role?.name as RoleType)
        }
        return userRole.role?.name === role
      }) ?? false
    )
  }

  const setSession = (session: LoginUserResponse) => {
    const stored: StoredAuth = {
      accessToken: session.accessToken,
      refreshToken: session.refreshToken,
    }
    setUser(session.user)
    localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(stored))
  }

  const logout = () => {
    setUser(null)
    localStorage.removeItem(AUTH_STORAGE_KEY)
  }

  const login = async (payload: LoginUserInput) => {
    const session = await authApi.login(payload)
    setSession(session)
    return session
  }

  const refreshUser = async () => {
    const currentUser = await authApi.me()
    setUser(currentUser)
  }

  const value = useMemo<AuthContextValue>(
    () => ({
      isAuthenticated: Boolean(user),
      user,
      accessToken: initialState?.accessToken ?? null,
      login,
      logout,
      setSession,
      // funksioni qe ben login
      hasRole,
      refreshUser,
    }),
    [user, hasRole],
  )
  // që mos me u kriju ky objekt çdo render

  if (isLoading) {
    return <LoadingUser />
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
