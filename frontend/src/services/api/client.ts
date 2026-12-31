// Reusable HTTP API client for the Qubsitu backend.
// - Configurable base URL (via VITE_API_BASE_URL, defaults to the local dev API).
// - JSON request/response handling.
// - Bearer Authorization header support (token held in memory only).
// - Consistent error handling mapped from the backend error envelope.
// No passwords or JWTs are persisted to localStorage/sessionStorage.

export interface ApiError extends Error {
  status?: number
  message: string
}

interface ErrorEnvelope {
  error?: { message?: string; statusCode?: number }
  message?: string
}

interface ApiClient {
  get<T>(path: string, options?: RequestInit): Promise<T>
  post<T>(path: string, body?: unknown, options?: RequestInit): Promise<T>
  patch<T>(path: string, body?: unknown, options?: RequestInit): Promise<T>
  setAuthToken(token: string | null): void
  clearAuthToken(): void
}

function parseJsonBody(res: Response): Promise<unknown> {
  const contentType = res.headers.get('content-type') ?? ''
  if (contentType.includes('application/json')) {
    return res.json()
  }
  return Promise.resolve(null)
}

function createApiClient(baseUrl: string): ApiClient {
  let authToken: string | null = null

  async function request<T>(
    path: string,
    init: RequestInit = {},
  ): Promise<T> {
    const { method = 'GET', body, headers, ...rest } = init

    const allHeaders: Record<string, string> = {
      'Content-Type': 'application/json',
      ...(headers as Record<string, string>),
    }
    if (authToken) {
      allHeaders.Authorization = `Bearer ${authToken}`
    }

    const fetchInit: RequestInit = {
      method,
      headers: allHeaders,
      ...rest,
    }
    if (body !== undefined) {
      // JSON.stringify accepts any value; the result is a string, which is a
      // valid BodyInit for fetch.
      fetchInit.body = JSON.stringify(body) as string
    }

    const res = await fetch(`${baseUrl}${path}`, fetchInit)
    const payload = (await parseJsonBody(res)) as ErrorEnvelope | null

    if (!res.ok) {
      const err = new Error(
        payload?.error?.message ??
        payload?.message ??
        `Request failed (${res.status})`,
      ) as ApiError
      err.status = res.status
      err.message =
        payload?.error?.message ?? payload?.message ?? `Request failed (${res.status})`
      throw err
    }

    return payload as T
  }

  return {
    setAuthToken(token: string | null): void {
      authToken = token
    },
    clearAuthToken(): void {
      authToken = null
    },
    get<T>(path: string, options?: RequestInit): Promise<T> {
      return request<T>(path, { ...options, method: 'GET' })
    },
    post<T>(path: string, body?: unknown, options?: RequestInit): Promise<T> {
      return request<T>(path, { ...options, method: 'POST', body: body as RequestInit['body'] })
    },
    patch<T>(path: string, body?: unknown, options?: RequestInit): Promise<T> {
      return request<T>(path, { ...options, method: 'PATCH', body: body as RequestInit['body'] })
    },
  }
}

const baseUrl =
  (import.meta.env.VITE_API_BASE_URL as string | undefined) ?? 'http://localhost:3001/api'

export const apiClient = createApiClient(baseUrl)
