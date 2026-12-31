// React context providing authentication state to the frontend.
// State: authenticated user and role. Actions: login, logout, fetchMe.
// The JWT is managed by authService (memory only) and attached to requests by
// apiClient's Authorization header.

import { createContext, useContext, useState, type ReactNode } from 'react'
import {
  login as apiLogin,
  logout as apiLogout,
  fetchMe as apiFetchMe,
  type AuthUser,
} from '../services/auth/authService'

interface AuthContextType {
  user: AuthUser | null
  role: string | null
  isAuthenticated: boolean
  isLoading: boolean
  login: (email: string, password: string) => Promise<void>
  logout: () => Promise<void>
  fetchMe: () => Promise<void>
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null)
  const [isLoading, setIsLoading] = useState(false)

  const isAuthenticated = user !== null
  const role = user?.role ?? null

  const doLogin = async (email: string, password: string): Promise<void> => {
    setIsLoading(true)
    try {
      const authUser = await apiLogin({ email, password, rememberMe: false })
      setUser(authUser)
    } finally {
      setIsLoading(false)
    }
  }

  const doLogout = async (): Promise<void> => {
    setIsLoading(true)
    try {
      await apiLogout()
    } finally {
      setUser(null)
      setIsLoading(false)
    }
  }

  const doFetchMe = async (): Promise<void> => {
    setIsLoading(true)
    try {
      const authUser = await apiFetchMe()
      setUser(authUser)
    } catch {
      // Invalid/expired/revoked token: treat as unauthenticated.
      setUser(null)
    } finally {
      setIsLoading(false)
    }
  }

  const value: AuthContextType = {
    user,
    role,
    isAuthenticated,
    isLoading,
    login: doLogin,
    logout: doLogout,
    fetchMe: doFetchMe,
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth(): AuthContextType {
  const ctx = useContext(AuthContext)
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return ctx
}
