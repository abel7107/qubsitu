import { checkDbHealth } from '../config/db'

export interface HealthResult {
  ok: boolean
  status: string
  services: Record<string, { ok: boolean; message?: string }>
}

export const healthService = {
  async checkHealth(): Promise<HealthResult> {
    const dbOk = await checkDbHealth()
    const services: Record<string, { ok: boolean; message?: string }> = {
      database: {
        ok: dbOk,
        message: dbOk ? undefined : 'Database unreachable',
      },
    }
    const ok = Object.values(services).every((s) => s.ok)
    return {
      ok,
      status: ok ? 'healthy' : 'degraded',
      services,
    }
  },
}
