import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import request from 'supertest'
import { createApp } from './app'

process.env.CORS_ORIGIN = 'http://localhost:5173'

const mockCheckDbHealth = vi.fn()

vi.mock('./config/db', () => ({
  prisma: { $queryRawUnsafe: vi.fn() },
  checkDbHealth: () => mockCheckDbHealth(),
  connectDb: vi.fn(),
  disconnectDb: vi.fn(),
}))

let app: ReturnType<typeof createApp>

beforeEach(() => {
  vi.clearAllMocks()
  app = createApp()
})

afterEach(() => {
  vi.restoreAllMocks()
})

describe('Application startup', () => {
  it('creates an Express app without crashing', () => {
    expect(app).toBeDefined()
  })
})

describe('GET /api/health', () => {
  it('reports healthy when database is reachable', async () => {
    mockCheckDbHealth.mockResolvedValue(true)

    const res = await request(app).get('/api/health')

    expect(res.status).toBe(200)
    expect(res.body.ok).toBe(true)
    expect(res.body.status).toBe('healthy')
    expect(res.body.services.database.ok).toBe(true)
  })

  it('reports degraded when database is unreachable', async () => {
    mockCheckDbHealth.mockResolvedValue(false)

    const res = await request(app).get('/api/health')

    expect(res.status).toBe(503)
    expect(res.body.ok).toBe(false)
    expect(res.body.status).toBe('degraded')
    expect(res.body.services.database.ok).toBe(false)
  })
})

describe('404 handling', () => {
  it('returns 404 for unknown routes', async () => {
    const res = await request(app).get('/api/unknown-route')

    expect(res.status).toBe(404)
    expect(res.body.success).toBe(false)
    expect(res.body.error.statusCode).toBe(404)
  })
})
