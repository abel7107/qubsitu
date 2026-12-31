import { Request, Response } from 'express'
import { healthService } from '../services/healthService'

export const healthController = {
  async health(_req: Request, res: Response): Promise<Response> {
    const result = await healthService.checkHealth()
    const status = result.ok ? 200 : 503
    return res.status(status).json(result)
  },
}
