// Authentication service backed by the real Express API.
// The JWT is held in memory only - never written to localStorage or sessionStorage.
// Backend contract:
//   POST /api/auth/login  { email, password } -> { success, data: { accessToken, user } }
//   POST /api/auth/logout -> { success, message }
//   GET  /api/auth/me    -> { success, data: { user } }

import { apiClient } from '../api/client'

export interface LoginCredentials {
  email: string
  password: string
  rememberMe: boolean
}

export interface AuthUser {
  id: string
  email: string
  role: string
  tokenVersion: number
  employeeId: string
  employeeNumber: string
  fullName: string
  status: string
}

interface LoginEnvelope {
  success: boolean
  data: { accessToken: string; user: AuthUser }
}

interface MeEnvelope {
  success: boolean
  data: { user: AuthUser }
}

// Token held in module-level memory only. It is lost on page refresh, which is
// intentional: no persistent token storage is used until the backend supports
// secure HttpOnly cookies (see completion report).
let currentToken: string | null = null

export function getToken(): string | null {
  return currentToken
}

export async function login(credentials: LoginCredentials): Promise<AuthUser> {
  const { data } = await apiClient.post<LoginEnvelope>('/auth/login', {
    email: credentials.email,
    password: credentials.password,
  })

  currentToken = data.accessToken
  apiClient.setAuthToken(data.accessToken)
  return data.user
}

export async function logout(): Promise<void> {
  // Always clear local state, even if the network call fails, so a logout
  // cannot leave the frontend in an authenticated state.
  try {
    await apiClient.post('/auth/logout')
  } finally {
    currentToken = null
    apiClient.clearAuthToken()
  }
}

export async function fetchMe(): Promise<AuthUser> {
  const { data } = await apiClient.get<MeEnvelope>('/auth/me')
  return data.user
}

export function isAuthenticated(): boolean {
  return currentToken !== null
}
