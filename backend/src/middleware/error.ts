import { NextFunction, Request, Response } from 'express'
import { ZodError } from 'zod'

export interface AppError extends Error {
  statusCode?: number
  isOperational?: boolean
}

export function createError(message: string, statusCode: number): AppError {
  const err = new Error(message) as AppError
  err.statusCode = statusCode
  err.isOperational = true
  return err
}

export function errorMiddleware(
  err: AppError,
  _req: Request,
  res: Response,
  _next: NextFunction,
): Response {
  const statusCode = err.statusCode ?? 500

  const errorBody: Record<string, unknown> = {
    message: err.message || 'Internal Server Error',
    statusCode,
  }

  if (err instanceof ZodError) {
    errorBody.message = 'Validation failed'
    errorBody.statusCode = 400
    const zodErr = err as unknown as { errors: Array<{ path: (string | number)[]; message: string }> }
    errorBody.details = zodErr.errors.map((e) => ({
      field: e.path.join('.'),
      message: e.message,
    }))
  }

  const response: Record<string, unknown> = {
    success: false,
    error: errorBody,
  }

  return res.status(statusCode).json(response)
}

export function notFoundMiddleware(_req: Request, res: Response): Response {
  return res.status(404).json({
    success: false,
    error: {
      message: 'Route not found',
      statusCode: 404,
    },
  })
}
